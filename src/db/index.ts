import { drizzle } from "drizzle-orm/bun-sqlite";
import { Database } from "bun:sqlite";
import * as schema from "./schema";

// Initialize SQLite database using Bun's built-in SQLite
const sqlite = new Database(process.env.DATABASE_URL || "./data.db", {
  create: true,
});

// Enable foreign keys for SQLite
sqlite.run("PRAGMA foreign_keys = ON");

// Create drizzle instance
export const db = drizzle(sqlite, { schema });

// Export schema for convenience
export * from "./schema";
