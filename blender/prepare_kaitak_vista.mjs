#!/usr/bin/env node
/**
 * Prepares the user's real Kai Tak Stadium photo as a clean, atmospheric
 * 2048x1280 (16:10) matchday stadium vista plate (`public/scene/stadium-kaitak.{png,webp}`).
 */

import path from "node:path";
import sharp from "sharp";

const SRC = "/Users/yutsz/.gemini/antigravity/brain/7699bbf3-a34f-423d-a845-7339beee4881/.user_uploaded/media_1797570722414_4e67db46.jpg";
const OUT_PNG = path.resolve("public/scene/stadium-kaitak.png");
const OUT_WEBP = path.resolve("public/scene/stadium-kaitak.webp");

const W = 2048;
const H = 1280;

function buildAtmosphereSvg() {
  // Soft feathered twilight tint over the upper glass/roof (zero hard edges!)
  // + subtle luminous stadium floodlight glow along the white roof truss
  const floodSpots = [220, 440, 680, 1368, 1608, 1828]
    .map(
      (cx) => `<circle cx="${cx}" cy="248" r="140" fill="url(#lampGlow)"/>`,
    )
    .join("");

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#e8f3ff" stop-opacity="0.48"/>
        <stop offset="45%" stop-color="#9cc6ff" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#9cc6ff" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="twilightGlass" cx="50%" cy="38%" r="44%">
        <stop offset="0%" stop-color="#0b1a36" stop-opacity="0.62"/>
        <stop offset="68%" stop-color="#122342" stop-opacity="0.42"/>
        <stop offset="100%" stop-color="#122342" stop-opacity="0.0"/>
      </radialGradient>
      <linearGradient id="pitchBoost" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#000000" stop-opacity="0"/>
        <stop offset="68%" stop-color="#000000" stop-opacity="0"/>
        <stop offset="100%" stop-color="#062812" stop-opacity="0.24"/>
      </linearGradient>
    </defs>

    <!-- Soft feathered twilight tint over the bright daytime window (no hard rectangle!) -->
    <rect width="${W}" height="${H}" fill="url(#twilightGlass)"/>
    <!-- Subtle roof floodlight bloom -->
    ${floodSpots}
    <rect width="${W}" height="${H}" fill="url(#pitchBoost)"/>
  </svg>`;
}

async function main() {
  const meta = await sharp(SRC).metadata();
  const srcW = meta.width || 1080;
  const srcH = meta.height || 1080;

  // Frame the lush green pitch + 啟德 mosaic stand + panoramic glass + white roof truss cleanly
  const cropH = Math.round(srcW * (H / W));
  const topOffset = Math.max(0, Math.min(srcH - cropH, Math.round(srcH * 0.29)));

  const baseBuf = await sharp(SRC)
    .extract({ left: 0, top: topOffset, width: srcW, height: cropH })
    .resize(W, H, { kernel: sharp.kernel.lanczos3 })
    .modulate({ brightness: 0.88, saturation: 1.16 })
    .linear(1.06, -6)
    .toBuffer();

  const finalImg = sharp(baseBuf).composite([
    { input: Buffer.from(buildAtmosphereSvg()), blend: "over" },
  ]);

  await finalImg.clone().png({ compressionLevel: 7 }).toFile(OUT_PNG);
  await finalImg.clone().webp({ quality: 88 }).toFile(OUT_WEBP);
  console.log("Wrote refined Kai Tak Stadium vista:", OUT_PNG);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
