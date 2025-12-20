import sharp from 'sharp';
import path from 'path';

// Configuration
const INPUT_PATH = '/Users/kota/.gemini/antigravity/brain/ba914993-d7f6-4565-aa34-22ff5bec2dc9/otovisu_neon_simplified_b_1766235000921.png';
const OUTPUT_DIR = path.join(process.cwd(), 'public');
const OUTPUT_MAIN = path.join(OUTPUT_DIR, 'logo.png');
const OUTPUT_ICO = path.join(OUTPUT_DIR, 'favicon.png'); // Will serve as favicon for now

async function processLogo() {
    try {
        console.log('Processing logo...');

        // 1. Load the image
        // Since it's a neon logo on black, we can try to make black transparent.
        // A simple threshold approach might leave jagged edges.
        // A better approach for "glowing" items is to use the luminance as the alpha channel,
        // but that makes the core transparent too if it's not white.
        // 
        // Heuristic:
        // - If pixel is close to black, reduce opacity.
        // - Sharp doesn't have a direct "replace color with alpha" easily without raw manipulation.
        // Let's iterate pixels.

        const { data, info } = await sharp(INPUT_PATH)
            .ensureAlpha()
            .raw()
            .toBuffer({ resolveWithObject: true });

        // data is a Buffer of rgba values
        const pixelArray = new Uint8ClampedArray(data.buffer);

        for (let i = 0; i < pixelArray.length; i += 4) {
            const r = pixelArray[i];
            const g = pixelArray[i + 1];
            const b = pixelArray[i + 2];

            // Calculate luminance or simply check black proximity
            // Let's simple check: if it's very dark, it's transparent.
            const brightness = (r + g + b) / 3;

            if (brightness < 10) {
                // Almost black -> fully transparent
                pixelArray[i + 3] = 0;
            } else if (brightness < 30) {
                // Dark gray -> semi transparent to smooth edges
                // Linear interpolation: 10 -> 0, 30 -> 255 (not quite, maybe 10->0, 30-> original alpha)
                // Let's just create a soft mask.
                const alpha = ((brightness - 10) / 20) * 255;
                pixelArray[i + 3] = Math.min(pixelArray[i + 3], alpha);
            }
            // Else keep original alpha (usually 255 from ensureAlpha)
        }

        // Reconstruction
        const processedImage = sharp(pixelArray, {
            raw: {
                width: info.width,
                height: info.height,
                channels: 4
            }
        });

        // Save Main Logo
        await processedImage
            .png()
            .toFile(OUTPUT_MAIN);
        console.log(`Saved logo to ${OUTPUT_MAIN}`);

        // Save Favicon (Resize to 64x64 or 192x192)
        await processedImage
            .resize(192, 192)
            .png()
            .toFile(OUTPUT_ICO);
        console.log(`Saved favicon to ${OUTPUT_ICO}`);

    } catch (error) {
        console.error('Error processing logo:', error);
    }
}

processLogo();
