#!/usr/bin/env node
/**
 * Mounts the 4 real football shirt photos into high-craft 800x1000 museum
 * shadow-box textures (`public/jerseys/*.webp` & `blender/assets/jerseys/*.png`)
 * using border flood-fill background removal (preserving white shirts like Japan!),
 * soft museum drop shadow, archival mat border, and brass nameplate.
 */

import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const PUBLIC_JERSEYS = path.resolve("public/jerseys");
const BLENDER_JERSEYS = path.resolve("blender/assets/jerseys");
const GATE_C_DIR = path.resolve("docs/previews/gate-c-jerseys-books");

for (const d of [PUBLIC_JERSEYS, BLENDER_JERSEYS, GATE_C_DIR]) {
  fs.mkdirSync(d, { recursive: true });
}

const W = 800;
const H = 1000;

/**
 * Flood-fill from image edges to knock out studio light/white background
 * without ever touching interior white fabric (crucial for Japan's white kit!).
 */
async function cutoutShirt(srcPath, targetW, targetH, bgThreshold = 232) {
  const { data, info } = await sharp(srcPath)
    .resize(targetW, targetH, { fit: "inside", background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width: w, height: h, channels } = info;
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isBg = (idx) => {
    const o = idx * channels;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    // Bright neutral studio backdrop
    return minC >= bgThreshold - 18 && maxC >= bgThreshold && maxC - minC <= 26;
  };

  const push = (x, y) => {
    const idx = y * w + x;
    if (visited[idx]) return;
    if (!isBg(idx)) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < w; x += 1) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y += 1) {
    push(0, y);
    push(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * channels + 3] = 0;
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }

  // 1px soft edge feather on pixels adjacent to transparent background
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const idx = y * w + x;
      if (data[idx * channels + 3] === 0) continue;
      let bgNeighbors = 0;
      if (data[(idx - 1) * channels + 3] === 0) bgNeighbors += 1;
      if (data[(idx + 1) * channels + 3] === 0) bgNeighbors += 1;
      if (data[(idx - w) * channels + 3] === 0) bgNeighbors += 1;
      if (data[(idx + w) * channels + 3] === 0) bgNeighbors += 1;
      if (bgNeighbors > 0) {
        data[idx * channels + 3] = Math.round(255 * (1 - bgNeighbors * 0.18));
      }
    }
  }

  return sharp(data, { raw: { width: w, height: h, channels } }).png().toBuffer();
}

function buildMatBackgroundSvg(plaqueTitle, plaqueSub, accentLine) {
  return Buffer.from(
    `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="matGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1d1a17"/>
          <stop offset="100%" stop-color="#12100e"/>
        </linearGradient>
        <radialGradient id="matSpot" cx="50%" cy="42%" r="52%">
          <stop offset="0%" stop-color="#2c2621" stop-opacity="0.65"/>
          <stop offset="100%" stop-color="#12100e" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#matGrad)"/>
      <rect width="${W}" height="${H}" fill="url(#matSpot)"/>
      <rect x="34" y="34" width="${W - 68}" height="${H - 68}" fill="none" stroke="#3a332d" stroke-width="2"/>
      <rect x="44" y="44" width="${W - 88}" height="${H - 88}" fill="none" stroke="${accentLine}" stroke-width="1.5" opacity="0.55"/>

      <!-- Museum Brass Nameplate -->
      <rect x="195" y="844" width="410" height="72" rx="4" fill="#171411" stroke="#b8904a" stroke-width="2"/>
      <circle cx="212" cy="880" r="3.5" fill="#b8904a"/>
      <circle cx="588" cy="880" r="3.5" fill="#b8904a"/>
      <text x="400" y="874" text-anchor="middle" fill="#f0eee6" font-family="Georgia, serif" font-size="22" font-weight="700" letter-spacing="1.4">${plaqueTitle}</text>
      <text x="400" y="900" text-anchor="middle" fill="#cfa762" font-family="Inter, sans-serif" font-size="13.5" font-weight="500" letter-spacing="2.1">${plaqueSub}</text>
    </svg>`,
  );
}

async function main() {
  const hkCleanArg = process.argv[2];
  const UPLOADS = "/Users/yutsz/.gemini/antigravity/brain/7699bbf3-a34f-423d-a845-7339beee4881/.user_uploaded";

  const SPECS = [
    {
      id: "chelsea-home",
      src: path.join(UPLOADS, "media_1797573035857_83d90690.jpg"),
      title: "CHELSEA FC",
      sub: "HOME SHIRT · WEST LONDON",
      accent: "#3b82f6",
      threshold: 235,
    },
    {
      id: "japan-away",
      src: path.join(UPLOADS, "media_1797573081430_46ad4424.jpg"),
      title: "JAPAN NATIONAL TEAM",
      sub: "AWAY SHIRT · SAMURAI BLUE",
      accent: "#60a5fa",
      threshold: 244,
    },
    {
      id: "hong-kong-home",
      src: hkCleanArg || path.join(UPLOADS, "media_1797573058363_329345c0.jpg"),
      title: "HONG KONG",
      sub: "HOME SHIRT · KAI TAK NIGHTS",
      accent: "#ef4444",
      threshold: 218,
    },
    {
      id: "sturm-graz-home",
      src: path.join(UPLOADS, "media_1797573106645_6c791ee6.jpg"),
      title: "SK STURM GRAZ",
      sub: "HOME SHIRT · GRAZ 2025",
      accent: "#d6d3cd",
      threshold: 235,
    },
  ];

  const previewCells = [];
  for (const s of SPECS) {
    const shirtPng = await cutoutShirt(s.src, 610, 670, s.threshold);
    const meta = await sharp(shirtPng).metadata();
    const left = Math.round((W - meta.width) / 2);
    const top = Math.round(108 + (690 - meta.height) / 2);

    // Soft dark drop-shadow behind shirt silhouette
    const shadowBuf = await sharp(shirtPng)
      .tint({ r: 0, g: 0, b: 0 })
      .modulate({ brightness: 0.05 })
      .blur(12)
      .toBuffer();

    const matSvg = buildMatBackgroundSvg(s.title, s.sub, s.accent);
    const finalBuf = await sharp(matSvg)
      .composite([
        { input: shadowBuf, left, top: top + 14, blend: "over" },
        { input: shirtPng, left, top, blend: "over" },
      ])
      .png({ compressionLevel: 7 })
      .toBuffer();

    await sharp(finalBuf).toFile(path.join(BLENDER_JERSEYS, `${s.id}.png`));
    await sharp(finalBuf).webp({ quality: 90 }).toFile(path.join(PUBLIC_JERSEYS, `${s.id}.webp`));
    previewCells.push(await sharp(finalBuf).resize(440, 550).toBuffer());
    console.log(`[Real Jersey] Mounted ${s.id} from ${path.basename(s.src)}`);
  }

  // Stitch 4-up real kit preview
  const pad = 20;
  const headerH = 56;
  const totalW = pad + 4 * (440 + pad);
  const totalH = headerH + pad + 550 + pad;
  const headerSvg = Buffer.from(
    `<svg width="${totalW}" height="${headerH}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#161412"/>
      <rect width="4" height="${headerH}" fill="#d97757"/>
      <text x="20" y="36" font-family="Inter, sans-serif" font-size="20" font-weight="600" fill="#f0eee6">Real Framed Football Shirts (No Kit Numbers · public/jerseys/*.webp)</text>
    </svg>`,
  );
  const comps = [{ input: headerSvg, top: 0, left: 0 }];
  for (let i = 0; i < 4; i += 1) {
    comps.push({ input: previewCells[i], top: headerH + pad, left: pad + i * (440 + pad) });
  }
  await sharp({
    create: { width: totalW, height: totalH, channels: 4, background: { r: 16, g: 14, b: 12, alpha: 1 } },
  })
    .composite(comps)
    .png({ compressionLevel: 8 })
    .toFile(path.join(GATE_C_DIR, "jersey-kit-art.png"));
  console.log("Updated docs/previews/gate-c-jerseys-books/jersey-kit-art.png");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
