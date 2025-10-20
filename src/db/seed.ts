import { db, users, designs } from "./index";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import Replicate from "replicate";
import { readdirSync, unlinkSync } from "fs";
import { join } from "path";

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN || "",
});

// Sample design prompts - images will be generated via AI
const SAMPLE_DESIGNS = [
  {
    prompt: "minimalist oak dining chair with curved backrest",
    style: "modern",
  },
  {
    prompt: "industrial metal bookshelf with reclaimed wood shelves",
    style: "industrial",
  },
  {
    prompt: "velvet emerald green accent chair with gold legs",
    style: "modern",
  },
  {
    prompt: "mid-century modern walnut coffee table with hairpin legs",
    style: "mid-century",
  },
  {
    prompt: "scandinavian white dresser with natural wood drawer fronts",
    style: "scandinavian",
  },
  {
    prompt: "modern leather sofa in cognac brown with chrome feet",
    style: "modern",
  },
  {
    prompt: "mid-century wooden bench with tapered legs",
    style: "mid-century",
  },
  {
    prompt: "contemporary gray sectional sofa with chaise lounge",
    style: "contemporary",
  },
  {
    prompt: "rustic farmhouse dining table made from reclaimed wood",
    style: "farmhouse",
  },
  {
    prompt: "art deco marble console table with brass geometric base",
    style: "art-deco",
  },
];

// Enhance prompt for better AI generation
function enhancePrompt(userPrompt: string): string {
  return `professional product photography, ${userPrompt}, white background, studio lighting, 4k, highly detailed, photorealistic, furniture design`;
}

// Generate and download image to examples folder
async function generateExampleImage(
  index: number,
  prompt: string
): Promise<string> {
  try {
    console.log(`🎨 Generating image ${index + 1}/10: "${prompt}"...`);

    // Check if Replicate API token is set
    if (!process.env.REPLICATE_API_TOKEN) {
      console.warn("⚠️  REPLICATE_API_TOKEN not set, using placeholder image");
      return `https://placehold.co/1024x1024/e8e8e8/666?text=Example+${index + 1}`;
    }

    const enhancedPrompt = enhancePrompt(prompt);

    // Generate image using SDXL
    const output = await replicate.run(
      "stability-ai/sdxl:39ed52f2a78e934b3ba6e2a89f5b1c712de7dfea535525255b1aa35c5565e08b",
      {
        input: {
          prompt: enhancedPrompt,
          negative_prompt:
            "cartoon, illustration, painting, drawing, art, sketch, deformed, distorted, disfigured, bad anatomy, wrong anatomy, extra limb, missing limb, floating limbs, mutated hands and fingers, disconnected limbs, mutation, mutated, ugly, disgusting, blurry, amputation, low quality",
          width: 1024,
          height: 1024,
          num_outputs: 1,
          scheduler: "K_EULER",
          num_inference_steps: 30,
          guidance_scale: 7.5,
        },
      }
    );

    // Extract URL from output
    let imageUrl: string;
    if (Array.isArray(output) && output.length > 0) {
      const firstOutput = output[0];
      if (typeof firstOutput === "object" && firstOutput !== null && "url" in firstOutput) {
        imageUrl = await firstOutput.url();
      } else if (typeof firstOutput === "string") {
        imageUrl = firstOutput;
      } else {
        throw new Error(`Unexpected output type: ${typeof firstOutput}`);
      }
    } else if (typeof output === "string") {
      imageUrl = output;
    } else {
      throw new Error(`Unexpected output format: ${typeof output}`);
    }

    console.log(`📥 Downloading image ${index + 1}...`);

    // Download image
    const imageResponse = await fetch(imageUrl);
    if (!imageResponse.ok) {
      throw new Error(`Failed to download: ${imageResponse.statusText}`);
    }

    const imageBuffer = await imageResponse.arrayBuffer();
    const fileName = `example-${index + 1}.png`;
    const filePath = `./public/images/examples/${fileName}`;

    // Save to examples folder
    await Bun.write(filePath, imageBuffer);

    const localPath = `/public/images/examples/${fileName}`;
    console.log(`✅ Saved: ${localPath}`);

    return localPath;
  } catch (error: any) {
    console.error(`❌ Failed to generate image ${index + 1}:`, error.message);
    // Return placeholder on error
    return `https://placehold.co/1024x1024/e8e8e8/666?text=Example+${index + 1}`;
  }
}

async function seed() {
  console.log("🌱 Seeding database...");

  try {
    // Clear existing example images
    console.log("🗑️  Deleting old example images...");
    const examplesDir = "./public/images/examples";
    try {
      const files = readdirSync(examplesDir);
      let deletedCount = 0;
      for (const file of files) {
        if (file.endsWith(".png")) {
          unlinkSync(join(examplesDir, file));
          deletedCount++;
        }
      }
      console.log(`✓ Deleted ${deletedCount} old example images`);
    } catch (err) {
      console.log("No existing images to delete");
    }

    // Clear existing data
    console.log("Clearing existing database data...");
    await db.delete(designs);
    await db.delete(users);

    // Create demo user
    console.log("Creating demo user...");
    const passwordHash = await bcrypt.hash("password123", 10);
    const [demoUser] = await db
      .insert(users)
      .values({
        email: "demo@furnityour.com",
        passwordHash,
      })
      .returning();

    if (!demoUser) {
      throw new Error("Failed to create demo user");
    }

    console.log(`✓ Created user: ${demoUser.email}`);

    // Generate images and create designs
    console.log("\n🎨 Generating AI images for sample designs...");
    console.log("This will take a few minutes...\n");

    for (let i = 0; i < SAMPLE_DESIGNS.length; i++) {
      const design = SAMPLE_DESIGNS[i];

      // Generate and download image
      const imageUrl = await generateExampleImage(i, design.prompt);

      // Insert design with generated image
      await db.insert(designs).values({
        userId: demoUser.id,
        prompt: design.prompt,
        imageUrl: imageUrl,
        style: design.style,
        status: "completed",
      });

      // Small delay between generations to avoid rate limits
      if (i < SAMPLE_DESIGNS.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }

    console.log(`\n✓ Created ${SAMPLE_DESIGNS.length} sample designs with AI-generated images`);
    console.log("\n✅ Seed completed successfully!");
    console.log("\nDemo credentials:");
    console.log("Email: demo@furnityour.com");
    console.log("Password: password123");
    console.log("\n📁 Example images saved to: /public/images/examples/");
    console.log("These images can now be committed to GitHub!");
  } catch (error) {
    console.error("❌ Seed failed:", error);
    process.exit(1);
  }

  process.exit(0);
}

seed();
