import Replicate from "replicate";
import { db, designs } from "../db";
import { eq, sql } from "drizzle-orm";

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN || "",
});

// Enhance user prompt with professional photography instructions
export function enhancePrompt(userPrompt: string): string {
  return `professional product photography, ${userPrompt}, white background, studio lighting, 4k, highly detailed, photorealistic, furniture design`;
}

// Generate image using Replicate
export async function generateFurnitureImage(
  designId: number,
  prompt: string
): Promise<void> {
  try {
    console.log(`🎨 Starting image generation for design ${designId}...`);

    // Check if Replicate API token is set
    if (!process.env.REPLICATE_API_TOKEN) {
      console.warn("⚠️  REPLICATE_API_TOKEN not set, using placeholder image");
      await updateDesignWithPlaceholder(designId, prompt);
      return;
    }

    // Enhance the prompt
    const enhancedPrompt = enhancePrompt(prompt);

    // Use SDXL model for high-quality images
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

    // SDXL returns an array of FileOutput objects or strings
    let imageUrl: string;

    if (Array.isArray(output) && output.length > 0) {
      const firstOutput = output[0];

      // Check if it's a FileOutput object with a url() method
      if (typeof firstOutput === "object" && firstOutput !== null && "url" in firstOutput) {
        imageUrl = await firstOutput.url();
        console.log(`✅ Got URL from FileOutput: ${imageUrl}`);
      } else if (typeof firstOutput === "string") {
        imageUrl = firstOutput;
        console.log(`✅ Got string URL: ${imageUrl}`);
      } else {
        throw new Error(`Unexpected array element type: ${typeof firstOutput}`);
      }
    } else if (typeof output === "string") {
      imageUrl = output;
      console.log(`✅ Got direct string URL: ${imageUrl}`);
    } else {
      throw new Error(`Unexpected output format from Replicate: ${typeof output}`);
    }

    // Ensure we have a valid URL string
    imageUrl = String(imageUrl); // Convert to string if it's a URL object

    if (!imageUrl || !imageUrl.startsWith("http")) {
      throw new Error(`Invalid image URL: ${imageUrl}`);
    }

    console.log(`✅ Image generated successfully for design ${designId}`);

    // Download image and store locally
    let localImagePath: string;
    try {
      console.log(`📥 Downloading image from Replicate...`);
      const imageResponse = await fetch(imageUrl);

      if (!imageResponse.ok) {
        throw new Error(`Failed to download image: ${imageResponse.statusText}`);
      }

      const imageBuffer = await imageResponse.arrayBuffer();
      const fileName = `${designId}-${Date.now()}.png`;
      const filePath = `./public/uploads/${fileName}`;

      // Save image to local filesystem
      await Bun.write(filePath, imageBuffer);

      // Store relative URL path (not absolute)
      localImagePath = `/public/uploads/${fileName}`;
      console.log(`💾 Image saved locally: ${localImagePath}`);
    } catch (downloadError: any) {
      console.warn(`⚠️  Failed to download image, using Replicate URL: ${downloadError.message}`);
      // Fallback to Replicate URL if download fails
      localImagePath = imageUrl;
    }

    // Update design with completed status and local image path
    await db
      .update(designs)
      .set({
        status: "completed",
        imageUrl: localImagePath,
        updatedAt: sql`(unixepoch())`,
      })
      .where(eq(designs.id, designId));
  } catch (error: any) {
    console.error(`❌ Image generation failed for design ${designId}:`, error);

    // Update design with failed status
    await db
      .update(designs)
      .set({
        status: "failed",
        errorMessage: error.message || "Image generation failed",
        updatedAt: sql`(unixepoch())`,
      })
      .where(eq(designs.id, designId));
  }
}

// Fallback for when API token is not configured
async function updateDesignWithPlaceholder(
  designId: number,
  prompt: string
): Promise<void> {
  // Generate a placeholder image URL based on the prompt
  const placeholderText = encodeURIComponent(
    prompt.slice(0, 30).replace(/ /g, "+")
  );
  const imageUrl = `https://placehold.co/1024x1024/e8e8e8/666?text=${placeholderText}`;

  await db
    .update(designs)
    .set({
      status: "completed",
      imageUrl,
      updatedAt: sql`(unixepoch())`,
    })
    .where(eq(designs.id, designId));

  console.log(`📦 Using placeholder image for design ${designId}`);
}

// Process a design that's in pending status
export async function processDesign(designId: number): Promise<void> {
  const [design] = await db
    .select()
    .from(designs)
    .where(eq(designs.id, designId))
    .limit(1);

  if (!design) {
    console.error(`Design ${designId} not found`);
    return;
  }

  if (design.status !== "pending") {
    console.log(
      `Design ${designId} is not pending (status: ${design.status})`
    );
    return;
  }

  await generateFurnitureImage(designId, design.prompt);
}

// Background job processor - processes all pending designs
export async function processPendingDesigns(): Promise<void> {
  const pendingDesigns = await db
    .select()
    .from(designs)
    .where(eq(designs.status, "pending"));

  console.log(`📋 Found ${pendingDesigns.length} pending designs to process`);

  for (const design of pendingDesigns) {
    await processDesign(design.id);
    // Add small delay to avoid rate limits
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}
