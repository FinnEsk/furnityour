import { Hono } from "hono";
import { setCookie, deleteCookie } from "hono/cookie";
import { db, users } from "../db";
import { eq } from "drizzle-orm";
import {
  hashPassword,
  verifyPassword,
  createToken,
  isValidEmail,
  isValidPassword,
} from "../lib/auth";
import { authMiddleware } from "../middleware/auth";

const auth = new Hono();

// POST /api/auth/register - Create new account
auth.post("/register", async (c) => {
  try {
    const body = await c.req.json();
    const { email, password } = body;

    // Validation
    if (!email || !password) {
      return c.json({ error: "Email and password are required" }, 400);
    }

    if (!isValidEmail(email)) {
      return c.json({ error: "Invalid email format" }, 400);
    }

    if (!isValidPassword(password)) {
      return c.json(
        { error: "Password must be at least 8 characters long" },
        400
      );
    }

    // Check if user already exists
    const [existingUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);

    if (existingUser) {
      return c.json({ error: "Email already registered" }, 409);
    }

    // Create user
    const passwordHash = await hashPassword(password);
    const [newUser] = await db
      .insert(users)
      .values({
        email: email.toLowerCase(),
        passwordHash,
      })
      .returning();

    if (!newUser) {
      return c.json({ error: "Failed to create user" }, 500);
    }

    // Create token
    const token = await createToken(newUser);

    // Set cookie
    setCookie(c, "auth_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/",
    });

    return c.json({
      user: {
        id: newUser.id,
        email: newUser.email,
        createdAt: newUser.createdAt,
      },
      token,
    });
  } catch (error) {
    console.error("Register error:", error);
    return c.json({ error: "Internal server error" }, 500);
  }
});

// POST /api/auth/login - Login
auth.post("/login", async (c) => {
  try {
    const body = await c.req.json();
    const { email, password } = body;

    // Validation
    if (!email || !password) {
      return c.json({ error: "Email and password are required" }, 400);
    }

    // Find user
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);

    if (!user) {
      return c.json({ error: "Invalid email or password" }, 401);
    }

    // Verify password
    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return c.json({ error: "Invalid email or password" }, 401);
    }

    // Create token
    const token = await createToken(user);

    // Set cookie
    setCookie(c, "auth_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/",
    });

    return c.json({
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt,
      },
      token,
    });
  } catch (error) {
    console.error("Login error:", error);
    return c.json({ error: "Internal server error" }, 500);
  }
});

// GET /api/auth/me - Get current user
auth.get("/me", authMiddleware, async (c) => {
  const user = c.get("user");

  return c.json({
    user: {
      id: user.id,
      email: user.email,
      createdAt: user.createdAt,
    },
  });
});

// POST /api/auth/logout - Logout
auth.post("/logout", async (c) => {
  deleteCookie(c, "auth_token", { path: "/" });
  return c.json({ message: "Logged out successfully" });
});

export default auth;
