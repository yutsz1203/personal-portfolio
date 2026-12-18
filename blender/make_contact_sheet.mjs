#!/usr/bin/env node
/**
 * Stitches 3–5 variation PNGs into a labeled contact-sheet.png using sharp.
 *
 * Usage:
 *   node blender/make_contact_sheet.mjs \
 *     --dir docs/previews/gate-a-layout-lighting \
 *     --title "Gate A — Room Layout, Framing & Lighting Mood" \
 *     --labels "Var 1: Classic Warm Library|Var 2: Diagonal Matchday Contrast|Var 3: Intimate Emerald Noir|Var 4: Grand Architectural Gallery"
 */

import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i += 1) {
    const key = argv[i];
    if (key.startsWith("--")) {
      const name = key.slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : "true";
      args[name] = val;
      if (val !== "true") i += 1;
    }
  }
  return args;
}

function escapeXml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function makeTextSvg(width, height, text, fontSize, fill = "#f0eee6", subtext = "") {
  const sub = subtext
    ? `<text x="24" y="${height - 14}" font-family="Inter, -apple-system, BlinkMacSystemFont, sans-serif" font-size="14" fill="#a89f94">${escapeXml(subtext)}</text>`
    : "";
  const mainY = subtext ? Math.round(height * 0.52) : Math.round(height * 0.64);
  return Buffer.from(
    `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#161412"/>
      <text x="24" y="${mainY}" font-family="Inter, -apple-system, BlinkMacSystemFont, sans-serif" font-size="${fontSize}" font-weight="600" fill="${fill}">${escapeXml(text)}</text>
      ${sub}
    </svg>`,
  );
}

function makeBadgeSvg(width, height, label, subtitle = "") {
  const sub = subtitle
    ? `<text x="16" y="${height - 12}" font-family="Inter, -apple-system, BlinkMacSystemFont, sans-serif" font-size="13" fill="#c7bfb4">${escapeXml(subtitle)}</text>`
    : "";
  const titleY = subtitle ? 24 : Math.round(height * 0.62);
  return Buffer.from(
    `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#1f1b18"/>
      <rect x="0" y="0" width="4" height="${height}" fill="#d97757"/>
      <text x="16" y="${titleY}" font-family="Inter, -apple-system, BlinkMacSystemFont, sans-serif" font-size="16" font-weight="600" fill="#f0eee6">${escapeXml(label)}</text>
      ${sub}
    </svg>`,
  );
}

async function main() {
  const args = parseArgs(process.argv);
  const dir = args.dir;
  if (!dir) {
    console.error("Missing --dir argument");
    process.exit(1);
  }
  const absDir = path.resolve(dir);
  const title = args.title || "Contact Sheet";
  const subtitle = args.subtitle || "";
  const outName = args.out || "contact-sheet.png";

  // Discover var-1.png .. var-5.png
  const varFiles = fs
    .readdirSync(absDir)
    .filter((f) => /^var-\d+\.png$/i.test(f))
    .sort((a, b) => {
      const na = parseInt(a.match(/\d+/)[0], 10);
      const nb = parseInt(b.match(/\d+/)[0], 10);
      return na - nb;
    });

  if (varFiles.length === 0) {
    console.error(`No var-N.png files found in ${absDir}`);
    process.exit(1);
  }

  const rawLabels = args.labels ? args.labels.split("|") : [];
  const rawSubs = args.sublabels ? args.sublabels.split("|") : [];

  const firstMeta = await sharp(path.join(absDir, varFiles[0])).metadata();
  const cellW = firstMeta.width || 960;
  const cellH = firstMeta.height || 600;
  const labelH = rawSubs.length > 0 ? 54 : 40;
  const headerH = subtitle ? 76 : 58;
  const pad = 20;

  const cols = varFiles.length <= 2 ? varFiles.length : 2;
  const rows = Math.ceil(varFiles.length / cols);

  const totalW = pad + cols * (cellW + pad);
  const totalH = headerH + pad + rows * (cellH + labelH + pad);

  const composites = [
    {
      input: makeTextSvg(totalW, headerH, title, 24, "#f0eee6", subtitle),
      top: 0,
      left: 0,
    },
  ];

  for (let i = 0; i < varFiles.length; i += 1) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const left = pad + col * (cellW + pad);
    const top = headerH + pad + row * (cellH + labelH + pad);

    const imgBuf = await sharp(path.join(absDir, varFiles[i]))
      .resize(cellW, cellH, { fit: "cover" })
      .toBuffer();

    const label = rawLabels[i] || `Variation ${i + 1}`;
    const sub = rawSubs[i] || "";

    composites.push(
      {
        input: makeBadgeSvg(cellW, labelH, label, sub),
        top,
        left,
      },
      {
        input: imgBuf,
        top: top + labelH,
        left,
      },
    );
  }

  const outPath = path.join(absDir, outName);
  await sharp({
    create: {
      width: totalW,
      height: totalH,
      channels: 4,
      background: { r: 16, g: 14, b: 12, alpha: 1 },
    },
  })
    .composite(composites)
    .png({ compressionLevel: 8 })
    .toFile(outPath);

  console.log(`Wrote contact sheet (${totalW}x${totalH}): ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
