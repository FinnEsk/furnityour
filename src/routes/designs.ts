import { Hono } from "hono";
import { db, designs, type Design } from "../db";
import { eq, and, desc, like, sql } from "drizzle-orm";
import { authMiddleware } from "../middleware/auth";
import { processDesign } from "../lib/ai";

const designRoutes = new Hono();

// GET /api/designs - List designs with pagination and search
designRoutes.get("/", async (c) => {
  try {
    const limit = parseInt(c.req.query("limit") || "20");
    const offset = parseInt(c.req.query("offset") || "0");
    const search = c.req.query("q") || "";
    const userId = c.req.query("userId");

    // Build query
    let query = db.select().from(designs);

    // Apply filters
    const conditions = [];
    if (search) {
      conditions.push(like(designs.prompt, `%${search}%`));
    }
    if (userId) {
      conditions.push(eq(designs.userId, parseInt(userId)));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as typeof query;
    }

    // Execute with pagination
    const results = await query
      .orderBy(desc(designs.createdAt))
      .limit(limit)
      .offset(offset);

    // Get total count
    const countResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(designs)
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    const totalCount = countResult[0]?.count || 0;

    return c.json({
      designs: results,
      pagination: {
        total: totalCount,
        limit,
        offset,
        hasMore: offset + limit < totalCount,
      },
    });
  } catch (error) {
    console.error("List designs error:", error);
    return c.json({ error: "Failed to fetch designs" }, 500);
  }
});

// GET /api/designs/:id - Get single design
designRoutes.get("/:id", async (c) => {
  try {
    const id = parseInt(c.req.param("id"));

    const [design] = await db
      .select()
      .from(designs)
      .where(eq(designs.id, id))
      .limit(1);

    if (!design) {
      return c.json({ error: "Design not found" }, 404);
    }

    return c.json({ design });
  } catch (error) {
    console.error("Get design error:", error);
    return c.json({ error: "Failed to fetch design" }, 500);
  }
});

// POST /api/designs - Create new design (triggers AI generation)
designRoutes.post("/", authMiddleware, async (c) => {
  try {
    const userId = c.get("userId");
    const body = await c.req.json();
    const { prompt, style } = body;

    // Validation
    if (!prompt || typeof prompt !== "string") {
      return c.json({ error: "Prompt is required" }, 400);
    }

    if (prompt.length < 5) {
      return c.json(
        { error: "Prompt must be at least 5 characters long" },
        400
      );
    }

    if (prompt.length > 500) {
      return c.json(
        { error: "Prompt must be less than 500 characters" },
        400
      );
    }

    // Content filtering - simple keyword check
    const blockedWords = [
      "nude",
      "nsfw",
      "explicit",
      "violence",
      "gore",
      "weapon",
    ];
    const lowerPrompt = prompt.toLowerCase();
    const hasBlockedContent = blockedWords.some((word) =>
      lowerPrompt.includes(word)
    );

    if (hasBlockedContent) {
      return c.json(
        { error: "Prompt contains inappropriate content" },
        400
      );
    }

    // Check rate limit - max designs per day
    const maxPerDay = parseInt(process.env.MAX_DESIGNS_PER_DAY || "10");
    const oneDayAgo = Math.floor((Date.now() - 24 * 60 * 60 * 1000) / 1000);

    const userDesignsToday = await db
      .select({ count: sql<number>`count(*)` })
      .from(designs)
      .where(
        and(
          eq(designs.userId, userId),
          sql`${designs.createdAt} > ${oneDayAgo}`
        )
      );

    if ((userDesignsToday[0]?.count || 0) >= maxPerDay) {
      return c.json(
        {
          error: `Rate limit exceeded. Maximum ${maxPerDay} designs per day.`,
        },
        429
      );
    }

    // Create design with pending status
    const [newDesign] = await db
      .insert(designs)
      .values({
        userId,
        prompt,
        style: style || null,
        status: "pending",
        imageUrl: null,
      })
      .returning();

    if (!newDesign) {
      return c.json({ error: "Failed to create design" }, 500);
    }

    // Trigger AI generation asynchronously (don't await - fire and forget)
    processDesign(newDesign.id).catch((err) => {
      console.error(`Failed to process design ${newDesign.id}:`, err);
    });

    return c.json({
      design: newDesign,
      message: "Design creation started. Image generation in progress...",
    });
  } catch (error) {
    console.error("Create design error:", error);
    return c.json({ error: "Failed to create design" }, 500);
  }
});

// PUT /api/designs/:id - Update design (regenerate or edit metadata)
designRoutes.put("/:id", authMiddleware, async (c) => {
  try {
    const userId = c.get("userId");
    const id = parseInt(c.req.param("id"));
    const body = await c.req.json();

    // Check design exists and user owns it
    const [existingDesign] = await db
      .select()
      .from(designs)
      .where(eq(designs.id, id))
      .limit(1);

    if (!existingDesign) {
      return c.json({ error: "Design not found" }, 404);
    }

    if (existingDesign.userId !== userId) {
      return c.json({ error: "Forbidden - not your design" }, 403);
    }

    // Update allowed fields
    const updates: any = {};

    if (body.prompt !== undefined) {
      updates.prompt = body.prompt;
      updates.status = "pending"; // Regenerate
      updates.replicateId = null;
    }

    if (body.style !== undefined) {
      updates.style = body.style;
    }

    if (Object.keys(updates).length === 0) {
      return c.json({ error: "No valid fields to update" }, 400);
    }

    updates.updatedAt = sql`(unixepoch())`;

    const [updatedDesign] = await db
      .update(designs)
      .set(updates)
      .where(eq(designs.id, id))
      .returning();

    if (!updatedDesign) {
      return c.json({ error: "Failed to update design" }, 500);
    }

    // If prompt was updated, trigger AI regeneration
    if (body.prompt !== undefined) {
      processDesign(updatedDesign.id).catch((err) => {
        console.error(`Failed to process design ${updatedDesign.id}:`, err);
      });
    }

    return c.json({ design: updatedDesign });
  } catch (error) {
    console.error("Update design error:", error);
    return c.json({ error: "Failed to update design" }, 500);
  }
});

// DELETE /api/designs/:id - Delete design
designRoutes.delete("/:id", authMiddleware, async (c) => {
  try {
    const userId = c.get("userId");
    const id = parseInt(c.req.param("id"));

    // Check design exists and user owns it
    const [existingDesign] = await db
      .select()
      .from(designs)
      .where(eq(designs.id, id))
      .limit(1);

    if (!existingDesign) {
      return c.json({ error: "Design not found" }, 404);
    }

    if (existingDesign.userId !== userId) {
      return c.json({ error: "Forbidden - not your design" }, 403);
    }

    // Delete design
    await db.delete(designs).where(eq(designs.id, id));

    return c.json({ message: "Design deleted successfully" });
  } catch (error) {
    console.error("Delete design error:", error);
    return c.json({ error: "Failed to delete design" }, 500);
  }
});

export default designRoutes;
