import { Hono } from "hono";
import { setCookie, getCookie, deleteCookie } from "hono/cookie";
import { authMiddleware, optionalAuthMiddleware } from "../middleware/auth";
import { db, designs, users } from "../db";
import { eq, desc, and, sql } from "drizzle-orm";
import {
  hashPassword,
  verifyPassword,
  createToken,
  isValidEmail,
  isValidPassword,
} from "../lib/auth";

// Import views
import { Home } from "../views/Home";
import { DesignDetail } from "../views/DesignDetail";
import { CreateDesign } from "../views/CreateDesign";
import { Login } from "../views/Login";
import { Register } from "../views/Register";
import { Profile } from "../views/Profile";

const pages = new Hono();

// Home / Browse page
pages.get("/", optionalAuthMiddleware, async (c) => {
  const user = c.get("user") || null;
  const limit = parseInt(c.req.query("limit") || "20");
  const offset = parseInt(c.req.query("offset") || "0");
  const search = c.req.query("q") || "";

  // Fetch designs
  let query = db.select().from(designs).where(eq(designs.status, "completed"));

  const results = await query.orderBy(desc(designs.createdAt)).limit(limit).offset(offset);

  // Get total count
  const countResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(designs)
    .where(eq(designs.status, "completed"));

  return c.html(
    <Home designs={results} user={user} total={countResult[0]?.count || 0} limit={limit} offset={offset} />
  );
});

// Design detail page
pages.get("/designs/:id", optionalAuthMiddleware, async (c) => {
  const user = c.get("user") || null;
  const id = parseInt(c.req.param("id"));

  const [design] = await db.select().from(designs).where(eq(designs.id, id)).limit(1);

  if (!design) {
    return c.html(<h1>Design not found</h1>, 404);
  }

  const isOwner = user ? design.userId === user.id : false;

  return c.html(<DesignDetail design={design} user={user} isOwner={isOwner} />);
});

// Create design page (GET)
pages.get("/create", authMiddleware, async (c) => {
  const user = c.get("user");
  return c.html(<CreateDesign user={user} />);
});

// Create design page (POST)
pages.post("/create", authMiddleware, async (c) => {
  const user = c.get("user");
  const userId = c.get("userId");

  try {
    const formData = await c.req.parseBody();
    const prompt = formData.prompt as string;
    const style = (formData.style as string) || null;

    // Validation
    if (!prompt || prompt.length < 5 || prompt.length > 500) {
      return c.html(<CreateDesign user={user} error="Prompt must be 5-500 characters" />);
    }

    // Content filtering
    const blockedWords = ["nude", "nsfw", "explicit", "violence", "gore", "weapon"];
    const lowerPrompt = prompt.toLowerCase();
    const hasBlockedContent = blockedWords.some((word) => lowerPrompt.includes(word));

    if (hasBlockedContent) {
      return c.html(<CreateDesign user={user} error="Prompt contains inappropriate content" />);
    }

    // Check rate limit
    const maxPerDay = parseInt(process.env.MAX_DESIGNS_PER_DAY || "10");
    const oneDayAgo = Math.floor((Date.now() - 24 * 60 * 60 * 1000) / 1000);

    const userDesignsToday = await db
      .select({ count: sql<number>`count(*)` })
      .from(designs)
      .where(and(eq(designs.userId, userId), sql`${designs.createdAt} > ${oneDayAgo}`));

    if ((userDesignsToday[0]?.count || 0) >= maxPerDay) {
      return c.html(
        <CreateDesign
          user={user}
          error={`Rate limit exceeded. Maximum ${maxPerDay} designs per day.`}
        />
      );
    }

    // Create design
    const [newDesign] = await db
      .insert(designs)
      .values({
        userId,
        prompt,
        style,
        status: "pending",
      })
      .returning();

    if (!newDesign) {
      return c.html(<CreateDesign user={user} error="Failed to create design" />);
    }

    // Trigger AI generation (imported in the parent file)
    const { processDesign } = await import("../lib/ai");
    processDesign(newDesign.id).catch((err) => {
      console.error(`Failed to process design ${newDesign.id}:`, err);
    });

    // Redirect to design detail page
    return c.redirect(`/designs/${newDesign.id}`);
  } catch (error) {
    console.error("Create design error:", error);
    return c.html(<CreateDesign user={user} error="An error occurred. Please try again." />);
  }
});

// Regenerate design
pages.post("/designs/:id/regenerate", authMiddleware, async (c) => {
  const userId = c.get("userId");
  const id = parseInt(c.req.param("id"));

  const [design] = await db.select().from(designs).where(eq(designs.id, id)).limit(1);

  if (!design || design.userId !== userId) {
    return c.redirect("/");
  }

  // Reset to pending status
  await db
    .update(designs)
    .set({
      status: "pending",
      errorMessage: null,
      updatedAt: sql`(unixepoch())`,
    })
    .where(eq(designs.id, id));

  // Trigger regeneration
  const { processDesign } = await import("../lib/ai");
  processDesign(id).catch((err) => {
    console.error(`Failed to process design ${id}:`, err);
  });

  return c.redirect(`/designs/${id}`);
});

// Delete design
pages.post("/designs/:id/delete", authMiddleware, async (c) => {
  const userId = c.get("userId");
  const id = parseInt(c.req.param("id"));

  const [design] = await db.select().from(designs).where(eq(designs.id, id)).limit(1);

  if (!design || design.userId !== userId) {
    return c.redirect("/");
  }

  await db.delete(designs).where(eq(designs.id, id));
  return c.redirect("/profile");
});

// Login page (GET)
pages.get("/login", async (c) => {
  return c.html(<Login />);
});

// Login page (POST)
pages.post("/login", async (c) => {
  try {
    const formData = await c.req.parseBody();
    const email = (formData.email as string)?.toLowerCase();
    const password = formData.password as string;

    if (!email || !password) {
      return c.html(<Login error="Email and password are required" />);
    }

    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

    if (!user) {
      return c.html(<Login error="Invalid email or password" />);
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return c.html(<Login error="Invalid email or password" />);
    }

    // Create token and set cookie
    const token = await createToken(user);
    setCookie(c, "auth_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return c.redirect("/");
  } catch (error) {
    console.error("Login error:", error);
    return c.html(<Login error="An error occurred. Please try again." />);
  }
});

// Register page (GET)
pages.get("/register", async (c) => {
  return c.html(<Register />);
});

// Register page (POST)
pages.post("/register", async (c) => {
  try {
    const formData = await c.req.parseBody();
    const email = (formData.email as string)?.toLowerCase();
    const password = formData.password as string;

    if (!email || !password) {
      return c.html(<Register error="Email and password are required" />);
    }

    if (!isValidEmail(email)) {
      return c.html(<Register error="Invalid email format" />);
    }

    if (!isValidPassword(password)) {
      return c.html(<Register error="Password must be at least 8 characters" />);
    }

    // Check if user exists
    const [existingUser] = await db.select().from(users).where(eq(users.email, email)).limit(1);

    if (existingUser) {
      return c.html(<Register error="Email already registered" />);
    }

    // Create user
    const passwordHash = await hashPassword(password);
    const [newUser] = await db
      .insert(users)
      .values({
        email,
        passwordHash,
      })
      .returning();

    if (!newUser) {
      return c.html(<Register error="Failed to create account" />);
    }

    // Create token and set cookie
    const token = await createToken(newUser);
    setCookie(c, "auth_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return c.redirect("/create");
  } catch (error) {
    console.error("Register error:", error);
    return c.html(<Register error="An error occurred. Please try again." />);
  }
});

// Profile page
pages.get("/profile", authMiddleware, async (c) => {
  const user = c.get("user");
  const userId = c.get("userId");

  // Fetch user's designs
  const userDesigns = await db
    .select()
    .from(designs)
    .where(eq(designs.userId, userId))
    .orderBy(desc(designs.createdAt));

  return c.html(<Profile user={user} designs={userDesigns} total={userDesigns.length} />);
});

// Logout
pages.post("/logout", async (c) => {
  deleteCookie(c, "auth_token", { path: "/" });
  return c.redirect("/");
});

export default pages;
