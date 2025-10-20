import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { serveStatic } from "hono/bun";
import auth from "./routes/auth";
import designs from "./routes/designs";
import pages from "./routes/pages";

const app = new Hono();

// Middleware
app.use("*", logger());
app.use(
  "*",
  cors({
    origin: "*",
    credentials: true,
  })
);

// Serve static files from public directory
app.use("/public/*", serveStatic({ root: "./" }));

// API Routes
app.route("/api/auth", auth);
app.route("/api/designs", designs);

// Health check
app.get("/api/health", (c) => {
  return c.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    version: "0.1.0",
  });
});

// Frontend page routes
app.route("/", pages);

// 404 handler
app.notFound((c) => {
  return c.json({ error: "Not found" }, 404);
});

// Error handler
app.onError((err, c) => {
  console.error("Server error:", err);
  return c.json({ error: "Internal server error" }, 500);
});

// Start server
const port = parseInt(process.env.PORT || "3000");

console.log(`🚀 FurnItYour server starting on port ${port}...`);

export default {
  port,
  fetch: app.fetch,
};
