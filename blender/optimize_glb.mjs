#!/usr/bin/env node
/**
 * Phase 2 GLB Optimizer & Hard Budget Enforcer (`npm run scene:build`).
 *
 *  1. Compresses `public/scene/study-raw.glb` with gltf-transform:
 *       - dedup + prune + Draco mesh compression + WebP texture encoding
 *       - Desktop (`study-desktop.glb`): max texture 2048px, quality 82
 *       - Mobile  (`study-mobile.glb`):  max texture 1024px, quality 76
 *  2. Converts `poster-desktop.png`, `poster-mobile.png`, `room-baked-off.png`,
 *     and `desk-baked-off.png` -> `.webp`, and removes intermediate `.png`/`.glb`.
 *  3. Enforces SPEC.md Section 3.8 hard budgets:
 *       - Desktop bundle (study-desktop.glb + poster-desktop.webp + stadium-poster.webp + baked-off maps) < 8.0 MB
 *       - Mobile  bundle (study-mobile.glb  + poster-mobile.webp  + stadium-poster.webp + baked-off maps) < 3.5 MB
 */

import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import draco3d from "draco3dgltf";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, draco, prune, textureCompress } from "@gltf-transform/functions";

const SCENE_DIR = path.resolve("public/scene");
const RAW_GLB = path.join(SCENE_DIR, "study-raw.glb");
const DESKTOP_GLB = path.join(SCENE_DIR, "study-desktop.glb");
const MOBILE_GLB = path.join(SCENE_DIR, "study-mobile.glb");

const DESKTOP_BUDGET_BYTES = 8.0 * 1024 * 1024;
const MOBILE_BUDGET_BYTES = 3.5 * 1024 * 1024;

function formatMB(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function optimizeVariant(io, inPath, outPath, maxTexSize, quality) {
  const doc = await io.read(inPath);
  await doc.transform(
    dedup(),
    prune(),
    textureCompress({
      encoder: sharp,
      targetFormat: "webp",
      resize: [maxTexSize, maxTexSize],
      quality,
    }),
    draco({ method: "edgebreaker" }),
  );
  await io.write(outPath, doc);
  const size = fs.statSync(outPath).size;
  console.log(`[Optimize] Wrote ${path.basename(outPath)} (${formatMB(size)}, maxTex=${maxTexSize})`);
  return size;
}

async function convertPngToWebp(baseName, quality) {
  const pngPath = path.join(SCENE_DIR, `${baseName}.png`);
  const webpPath = path.join(SCENE_DIR, `${baseName}.webp`);
  if (fs.existsSync(pngPath)) {
    await sharp(pngPath).webp({ quality }).toFile(webpPath);
    fs.unlinkSync(pngPath);
    console.log(`[WebP] Converted ${baseName}.webp (${Math.round(fs.statSync(webpPath).size / 1024)} KB)`);
  }
  return fs.existsSync(webpPath) ? fs.statSync(webpPath).size : 0;
}

function unlinkIfExists(filename) {
  const p = path.join(SCENE_DIR, filename);
  if (fs.existsSync(p)) {
    fs.unlinkSync(p);
  }
}

async function main() {
  if (!fs.existsSync(RAW_GLB)) {
    console.error(`Missing ${RAW_GLB}. Run blender/build_study.py first.`);
    process.exit(1);
  }

  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      "draco3d.decoder": await draco3d.createDecoderModule(),
      "draco3d.encoder": await draco3d.createEncoderModule(),
    });

  const desktopGlbSize = await optimizeVariant(io, RAW_GLB, DESKTOP_GLB, 2048, 82);
  const mobileGlbSize = await optimizeVariant(io, RAW_GLB, MOBILE_GLB, 1024, 76);

  // Clean up uncompressed raw GLB & temporary baked-on PNGs
  fs.unlinkSync(RAW_GLB);
  unlinkIfExists("room-baked-on.png");
  unlinkIfExists("desk-baked-on.png");

  const posterDesktopSize = await convertPngToWebp("poster-desktop", 86);
  const posterMobileSize = await convertPngToWebp("poster-mobile", 84);
  const roomOffSize = await convertPngToWebp("room-baked-off", 80);
  const deskOffSize = await convertPngToWebp("desk-baked-off", 80);
  const stadiumPosterPath = path.join(SCENE_DIR, "stadium-poster.webp");
  const stadiumSize = fs.existsSync(stadiumPosterPath) ? fs.statSync(stadiumPosterPath).size : 0;

  const bakedOffTotal = roomOffSize + deskOffSize;
  const desktopTotal = desktopGlbSize + posterDesktopSize + stadiumSize + bakedOffTotal;
  const mobileTotal = mobileGlbSize + posterMobileSize + stadiumSize + bakedOffTotal;

  console.log("\n=== Phase 2 Asset Budget Report ===");
  console.log(
    `Desktop bundle: ${formatMB(desktopTotal)} / 8.00 MB limit ` +
      `(glb=${formatMB(desktopGlbSize)}, poster=${Math.round(posterDesktopSize / 1024)}KB, ` +
      `stadium=${Math.round(stadiumSize / 1024)}KB, bakedOff=${Math.round(bakedOffTotal / 1024)}KB)`,
  );
  console.log(
    `Mobile bundle:  ${formatMB(mobileTotal)} / 3.50 MB limit ` +
      `(glb=${formatMB(mobileGlbSize)}, poster=${Math.round(posterMobileSize / 1024)}KB, ` +
      `stadium=${Math.round(stadiumSize / 1024)}KB, bakedOff=${Math.round(bakedOffTotal / 1024)}KB)`,
  );

  let failed = false;
  if (desktopTotal >= DESKTOP_BUDGET_BYTES) {
    console.error(`BUDGET EXCEEDED: Desktop bundle ${formatMB(desktopTotal)} >= 8.00 MB`);
    failed = true;
  }
  if (mobileTotal >= MOBILE_BUDGET_BYTES) {
    console.error(`BUDGET EXCEEDED: Mobile bundle ${formatMB(mobileTotal)} >= 3.50 MB`);
    failed = true;
  }
  if (failed) process.exit(1);
  console.log("Budget check PASSED!\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
