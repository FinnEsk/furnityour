import { createMiddleware } from "hono/factory";
import { getCookie } from "hono/cookie";
import { verifyToken } from "../lib/auth";
import { db, users } from "../db";
import { eq } from "drizzle-orm";

// Type augmentation for Hono context
declare module "hono" {
  interface ContextVariableMap {
    user: typeof users.$inferSelect;
    userId: number;
  }
}

// Auth middleware - protects routes
export const authMiddleware = createMiddleware(async (c, next) => {
  // Try to get token from cookie first, then Authorization header
  let token = getCookie(c, "auth_token");

  if (!token) {
    const authHeader = c.req.header("Authorization");
    if (authHeader?.startsWith("Bearer ")) {
      token = authHeader.substring(7);
    }
  }

  if (!token) {
    return c.json({ error: "Unauthorized - No token provided" }, 401);
  }

  const payload = await verifyToken(token);
  if (!payload) {
    return c.json({ error: "Unauthorized - Invalid token" }, 401);
  }

  // Fetch user from database
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, payload.sub))
    .limit(1);

  if (!user) {
    return c.json({ error: "Unauthorized - User not found" }, 401);
  }

  // Set user in context
  c.set("user", user);
  c.set("userId", user.id);

  await next();
});

// Optional auth - doesn't fail if no token, just sets user if available
export const optionalAuthMiddleware = createMiddleware(async (c, next) => {
  let token = getCookie(c, "auth_token");

  if (!token) {
    const authHeader = c.req.header("Authorization");
    if (authHeader?.startsWith("Bearer ")) {
      token = authHeader.substring(7);
    }
  }

  if (token) {
    const payload = await verifyToken(token);
    if (payload) {
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, payload.sub))
        .limit(1);

      if (user) {
        c.set("user", user);
        c.set("userId", user.id);
      }
    }
  }

  await next();
});
