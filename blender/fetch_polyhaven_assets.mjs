#!/usr/bin/env node
/**
 * Downloads verified CC0 PBR textures and low-poly 3D hero models from
 * Poly Haven (https://polyhaven.com, CC0 1.0 Universal Public Domain) into
 * `blender/assets/` and writes `blender/assets/CREDITS.md`.
 */

import fs from "node:fs";
import path from "node:path";

const ASSETS_DIR = path.resolve("blender/assets");
const TEX_DIR = path.join(ASSETS_DIR, "textures");
const MOD_DIR = path.join(ASSETS_DIR, "models");

fs.mkdirSync(TEX_DIR, { recursive: true });
fs.mkdirSync(MOD_DIR, { recursive: true });

const TEXTURES = [
  "american_walnut_veneer",
  "dark_wood",
  "dark_wooden_planks",
  "brown_leather",
  "poly_wool_herringbone",
  "painted_plaster_wall",
  "plastered_wall_02",
  "beige_wall_001",
  "oak_veneer_01",
  "fine_grained_wood",
  "wood_table_001",
  "natural_walnut_veneer",
  "rough_linen",
];

const MODELS = [
  "potted_plant_04",
  "mantel_clock_01",
  "decorative_book_set_01",
  "binder_notebook",
];

async function downloadFile(url, destPath) {
  if (fs.existsSync(destPath) && fs.statSync(destPath).size > 0) {
    return;
  }
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(destPath, buf);
}

async function fetchTexture(slug) {
  const res = await fetch(`https://api.polyhaven.com/files/${slug}`);
  if (!res.ok) throw new Error(`Failed metadata for texture ${slug}`);
  const data = await res.json();
  const outDir = path.join(TEX_DIR, slug);
  fs.mkdirSync(outDir, { recursive: true });

  const maps = ["Diffuse", "Rough", "nor_gl"];
  const downloaded = [];
  for (const mapKey of maps) {
    const mapObj = data[mapKey]?.["1k"];
    if (!mapObj) continue;
    const fmt = mapObj.jpg ? "jpg" : mapObj.png ? "png" : null;
    if (!fmt) continue;
    const url = mapObj[fmt].url;
    const dest = path.join(outDir, `${mapKey.toLowerCase()}.${fmt}`);
    await downloadFile(url, dest);
    downloaded.push(path.basename(dest));
  }
  console.log(`[Texture] ${slug}: ${downloaded.join(", ")}`);
  return { slug, type: "Texture (1K PBR)", url: `https://polyhaven.com/a/${slug}` };
}

async function fetchModel(slug) {
  const res = await fetch(`https://api.polyhaven.com/files/${slug}`);
  if (!res.ok) throw new Error(`Failed metadata for model ${slug}`);
  const data = await res.json();
  const gltfEntry = data.gltf?.["1k"]?.gltf;
  if (!gltfEntry) {
    console.warn(`[Model] ${slug}: no 1k gltf found, skipping`);
    return null;
  }
  const outDir = path.join(MOD_DIR, slug);
  fs.mkdirSync(outDir, { recursive: true });

  const mainFile = path.join(outDir, `${slug}.gltf`);
  await downloadFile(gltfEntry.url, mainFile);

  if (gltfEntry.include) {
    for (const [relPath, info] of Object.entries(gltfEntry.include)) {
      await downloadFile(info.url, path.join(outDir, relPath));
    }
  }
  console.log(`[Model] ${slug}: downloaded glTF + ${Object.keys(gltfEntry.include || {}).length} linked files`);
  return { slug, type: "3D Model (1K glTF)", url: `https://polyhaven.com/a/${slug}` };
}

async function main() {
  const credits = [];
  for (const slug of TEXTURES) {
    credits.push(await fetchTexture(slug));
  }
  for (const slug of MODELS) {
    const entry = await fetchModel(slug);
    if (entry) credits.push(entry);
  }

  const lines = [
    "# Blender Assets Credits (CC0 Public Domain)",
    "",
    "All external PBR textures and 3D hero props under `blender/assets/` are sourced from **Poly Haven** under the **CC0 1.0 Universal** license and baked into the local Cycles scene.",
    "",
    "| Asset | Type | Source | License |",
    "| :--- | :--- | :--- | :--- |",
    ...credits.map((c) => `| \`${c.slug}\` | ${c.type} | ${c.url} | CC0 1.0 |`),
    "",
  ];
  fs.writeFileSync(path.join(ASSETS_DIR, "CREDITS.md"), lines.join("\n"));
  console.log("Wrote blender/assets/CREDITS.md");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
