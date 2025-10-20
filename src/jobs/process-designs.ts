#!/usr/bin/env bun
/**
 * Background job processor for AI image generation
 *
 * This script processes all pending designs and generates images.
 * Can be run as a cron job or manually.
 *
 * Usage:
 *   bun run src/jobs/process-designs.ts
 */

import { processPendingDesigns } from "../lib/ai";

console.log("🤖 Starting design processing job...");
console.log(`Time: ${new Date().toISOString()}\n`);

await processPendingDesigns();

console.log("\n✅ Job completed!");
process.exit(0);
