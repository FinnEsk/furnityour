# Example Images

This directory contains AI-generated example images used by the seed script to demonstrate the FurnItYour platform.

## How It Works

When you run `bun run seed`, the script will:
1. Delete any existing `.png` files in this directory
2. Generate 10 new AI-powered furniture images using the Replicate API
3. Download and save them to this folder (as `example-1.png` through `example-10.png`)
4. Create database entries pointing to these local images

## Benefits

- **Permanent Storage**: Images are saved locally and won't expire (unlike Replicate's temporary URLs)
- **Version Control**: These images can be committed to GitHub for demo purposes
- **No API Required for Demos**: Once generated, the images persist and work offline
- **Consistent Examples**: Same high-quality AI-generated furniture for all installations

## File Naming

Images are automatically named:
- `example-1.png` - First design (minimalist oak dining chair)
- `example-2.png` - Second design (industrial bookshelf)
- ... and so on through `example-10.png`

## Regenerating Images

To regenerate fresh AI images:
1. Ensure `REPLICATE_API_TOKEN` is set in your `.env` file
2. Run `bun run seed`
3. Wait ~5-10 minutes for all 10 images to generate
4. The old images will be automatically deleted and replaced

**Note**: Each regeneration costs approximately $0.10-0.20 in Replicate credits (10 images × ~$0.01-0.02 per image).

## File Size

Each AI-generated image is approximately 1-2MB in size. Total directory size when fully populated: ~10-20MB.
