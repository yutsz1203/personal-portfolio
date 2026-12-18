#!/usr/bin/env node
/**
 * Gate C Asset Generator:
 *  1. Generates high-craft 800x1000 framed football jersey textures for:
 *       - Chelsea FC (Home)         -> public/jerseys/chelsea-home.webp
 *       - Japan National Team (Away)-> public/jerseys/japan-away.webp
 *       - Hong Kong (Home)          -> public/jerseys/hong-kong-home.webp
 *       - SK Sturm Graz (Home)      -> public/jerseys/sturm-graz-home.webp
 *     (Plus PNG copies in blender/assets/jerseys/ for Blender Cycles and a 4-up
 *     high-res preview in docs/previews/gate-c-jerseys-books/jersey-kit-art.png.)
 *  2. Converts real book covers from public/books/ into blender/assets/book_covers/*.png
 *     so Blender Cycles binds all 8 featured Book_Item_01..08 covers cleanly.
 */

import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const PUBLIC_JERSEYS = path.resolve("public/jerseys");
const BLENDER_JERSEYS = path.resolve("blender/assets/jerseys");
const BLENDER_BOOKS = path.resolve("blender/assets/book_covers");
const GATE_C_DIR = path.resolve("docs/previews/gate-c-jerseys-books");

for (const d of [PUBLIC_JERSEYS, BLENDER_JERSEYS, BLENDER_BOOKS, GATE_C_DIR]) {
  fs.mkdirSync(d, { recursive: true });
}

const W = 800;
const H = 1000;

function buildJerseySvg(spec) {
  const {
    matBg,
    shirtPrimary,
    shirtDark,
    collarColor,
    cuffColor,
    stripeMode,
    crestBg,
    crestRing,
    crestText,
    numberText,
    numberColor,
    plaqueTitle,
    plaqueSub,
    accentLine,
  } = spec;

  // Realistic tailored football shirt silhouette (folded sleeves museum-mounted look)
  const shirtPath =
    "M 272 184 L 332 168 Q 400 212 468 168 L 528 184 L 664 268 L 620 402 L 548 362 L 542 752 Q 400 768 258 752 L 252 362 L 180 402 L 136 268 Z";

  let patternDefs = "";
  let patternOverlay = "";

  if (stripeMode === "chelsea_jacquard") {
    patternDefs = `
      <pattern id="pat" width="36" height="36" patternUnits="userSpaceOnUse">
        <path d="M 18 0 L 36 18 L 18 36 L 0 18 Z" fill="none" stroke="#1860c4" stroke-width="1.5" opacity="0.35"/>
        <circle cx="18" cy="18" r="2.2" fill="#2c7be5" opacity="0.25"/>
      </pattern>`;
    patternOverlay = `<path d="${shirtPath}" fill="url(#pat)"/>`;
  } else if (stripeMode === "japan_origami") {
    patternDefs = `
      <pattern id="pat" width="48" height="48" patternUnits="userSpaceOnUse">
        <polygon points="0,0 48,0 24,24" fill="#d9e2f2" opacity="0.38"/>
        <polygon points="24,24 48,48 0,48" fill="#c7d5ec" opacity="0.28"/>
      </pattern>`;
    patternOverlay = `
      <path d="${shirtPath}" fill="url(#pat)"/>
      <path d="M 258 370 L 296 370 L 292 752 L 258 752 Z" fill="#1d3b72" opacity="0.88"/>
      <path d="M 542 370 L 504 370 L 508 752 L 542 752 Z" fill="#1d3b72" opacity="0.88"/>
      <path d="M 296 370 L 304 370 L 300 752 L 292 752 Z" fill="#c8102e" opacity="0.85"/>
      <path d="M 504 370 L 496 370 L 500 752 L 508 752 Z" fill="#c8102e" opacity="0.85"/>`;
  } else if (stripeMode === "hk_diagonal") {
    patternDefs = `
      <pattern id="pat" width="44" height="44" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
        <rect width="20" height="44" fill="#9e0b22" opacity="0.36"/>
      </pattern>`;
    patternOverlay = `
      <path d="${shirtPath}" fill="url(#pat)"/>
      <path d="M 262 726 Q 400 742 538 726 L 540 742 Q 400 758 260 742 Z" fill="#f3f1ec" opacity="0.85"/>`;
  } else if (stripeMode === "sturm_stripes") {
    patternDefs = `
      <pattern id="pat" width="64" height="64" patternUnits="userSpaceOnUse">
        <rect x="0" y="0" width="32" height="64" fill="#141518"/>
        <rect x="32" y="0" width="32" height="64" fill="#eceae4"/>
      </pattern>`;
    patternOverlay = `<path d="${shirtPath}" fill="url(#pat)"/>`;
  }

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="matGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${matBg}"/>
        <stop offset="100%" stop-color="#141210"/>
      </linearGradient>
      <linearGradient id="fabricShade" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#000000" stop-opacity="0.28"/>
        <stop offset="18%" stop-color="#ffffff" stop-opacity="0.06"/>
        <stop offset="50%" stop-color="#ffffff" stop-opacity="0.10"/>
        <stop offset="82%" stop-color="#000000" stop-opacity="0.08"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0.32"/>
      </linearGradient>
      <linearGradient id="shirtBase" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${shirtPrimary}"/>
        <stop offset="100%" stop-color="${shirtDark}"/>
      </linearGradient>
      <filter id="dropShadow" x="-15%" y="-10%" width="130%" height="125%">
        <feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#000000" flood-opacity="0.58"/>
      </filter>
      <clipPath id="shirtClip">
        <path d="${shirtPath}"/>
      </clipPath>
      ${patternDefs}
    </defs>

    <!-- Archival Shadow-Box Mat Backing -->
    <rect width="${W}" height="${H}" fill="url(#matGrad)"/>
    <!-- Subtle inner archival bevel border -->
    <rect x="36" y="36" width="${W - 72}" height="${H - 72}" fill="none" stroke="#3a332d" stroke-width="2"/>
    <rect x="46" y="46" width="${W - 92}" height="${H - 92}" fill="none" stroke="${accentLine}" stroke-width="1.5" opacity="0.55"/>

    <!-- Shirt Silhouette with Realistic Museum Shadow-Box Drop Shadow -->
    <g filter="url(#dropShadow)">
      <path d="${shirtPath}" fill="url(#shirtBase)"/>
    </g>

    <!-- Kit Pattern / Stripes clipped cleanly to shirt -->
    <g clip-path="url(#shirtClip)">
      ${patternOverlay}
      <!-- Subtle vertical fabric drape folds -->
      <path d="M 315 215 Q 308 480 318 756" stroke="#000000" stroke-width="18" fill="none" opacity="0.08"/>
      <path d="M 485 215 Q 492 480 482 756" stroke="#000000" stroke-width="18" fill="none" opacity="0.08"/>
      <path d="M 400 220 L 400 760" stroke="#ffffff" stroke-width="24" fill="none" opacity="0.05"/>
      <!-- Sleeve Cuffs -->
      <polygon points="130,270 198,295 186,412 128,390" fill="${cuffColor}" opacity="0.92"/>
      <polygon points="670,270 602,295 614,412 672,390" fill="${cuffColor}" opacity="0.92"/>
      <!-- Overall Cylindrical Fabric Shading -->
      <path d="${shirtPath}" fill="url(#fabricShade)"/>
    </g>

    <!-- Collar Ribbing (V-neck / crew finish) -->
    <path d="M 326 164 Q 400 226 474 164 L 460 156 Q 400 202 340 156 Z" fill="${collarColor}"/>
    <path d="M 332 168 Q 400 218 468 168" fill="none" stroke="#ffffff" stroke-width="2.5" opacity="0.35"/>

    <!-- Woven Club / Team Crest Medallion (Left Chest) -->
    <g transform="translate(466, 304)">
      <circle cx="0" cy="0" r="30" fill="${crestBg}" stroke="${crestRing}" stroke-width="4"/>
      <circle cx="0" cy="0" r="22" fill="none" stroke="${crestRing}" stroke-width="1.5" opacity="0.7"/>
      <text x="0" y="7" text-anchor="middle" fill="${crestRing}" font-family="Georgia, serif" font-size="16" font-weight="700">${crestText}</text>
    </g>

    <!-- Subtle Kit Manufacturer Emblem (Right Chest) -->
    <g transform="translate(334, 304)" opacity="0.88">
      <path d="M -18 4 Q 0 -10 20 -4 Q 2 4 -14 10 Z" fill="${numberColor}"/>
    </g>

    <!-- Front Kit Accent Number / Emblem Band -->
    <text x="400" y="510" text-anchor="middle" fill="${numberColor}" font-family="Inter, -apple-system, sans-serif" font-size="112" font-weight="800" opacity="0.92" letter-spacing="-4">${numberText}</text>

    <!-- Museum Brass Nameplate at Bottom of Shadow Box -->
    <rect x="210" y="838" width="380" height="72" rx="4" fill="#181512" stroke="#b58d47" stroke-width="2"/>
    <circle cx="226" cy="874" r="3.5" fill="#b58d47"/>
    <circle cx="574" cy="874" r="3.5" fill="#b58d47"/>
    <text x="400" y="868" text-anchor="middle" fill="#f0eee6" font-family="Georgia, serif" font-size="22" font-weight="700" letter-spacing="1.5">${plaqueTitle}</text>
    <text x="400" y="894" text-anchor="middle" fill="#cfa762" font-family="Inter, sans-serif" font-size="14" font-weight="500" letter-spacing="2.2">${plaqueSub}</text>
  </svg>`;
}

const JERSEYS = [
  {
    id: "chelsea-home",
    matBg: "#1e1b18",
    shirtPrimary: "#06499e",
    shirtDark: "#032d68",
    collarColor: "#f4f4f0",
    cuffColor: "#d9b15f",
    stripeMode: "chelsea_jacquard",
    crestBg: "#043478",
    crestRing: "#e6c373",
    crestText: "CFC",
    numberText: "10",
    numberColor: "#f4f4f0",
    plaqueTitle: "CHELSEA FC",
    plaqueSub: "HOME SHIRT · WEST LONDON",
    accentLine: "#3b82f6",
  },
  {
    id: "japan-away",
    matBg: "#1b1d22",
    shirtPrimary: "#f2f4f8",
    shirtDark: "#d8dee8",
    collarColor: "#1d3b72",
    cuffColor: "#1d3b72",
    stripeMode: "japan_origami",
    crestBg: "#1d3b72",
    crestRing: "#f2f4f8",
    crestText: "JPN",
    numberText: "14",
    numberColor: "#1d3b72",
    plaqueTitle: "JAPAN NATIONAL TEAM",
    plaqueSub: "AWAY SHIRT · SAMURAI BLUE",
    accentLine: "#60a5fa",
  },
  {
    id: "hong-kong-home",
    matBg: "#1f1918",
    shirtPrimary: "#c8102e",
    shirtDark: "#8c0a1f",
    collarColor: "#f5f3ee",
    cuffColor: "#f5f3ee",
    stripeMode: "hk_diagonal",
    crestBg: "#9b0c23",
    crestRing: "#f5f3ee",
    crestText: "HKG",
    numberText: "7",
    numberColor: "#f5f3ee",
    plaqueTitle: "HONG KONG",
    plaqueSub: "HOME SHIRT · KAI TAK NIGHTS",
    accentLine: "#ef4444",
  },
  {
    id: "sturm-graz-home",
    matBg: "#1c1a18",
    shirtPrimary: "#18191c",
    shirtDark: "#101114",
    collarColor: "#101114",
    cuffColor: "#eceae4",
    stripeMode: "sturm_stripes",
    crestBg: "#111214",
    crestRing: "#f0eee6",
    crestText: "SK",
    numberText: "19",
    numberColor: "#d97757",
    plaqueTitle: "SK STURM GRAZ",
    plaqueSub: "HOME SHIRT · GRAZ 2025",
    accentLine: "#d6d3cd",
  },
];

// Exact 8 featured books mapped 1:1 to Book_Item_01..08 (from src/content/jerseys.ts)
const FEATURED_BOOK_FILES = [
  "book-7ec23095c8.jpg",                                    // 01 孫子兵法
  "just-keep-buying.webp",                                  // 02 Just Keep Buying
  "atomic-habits.webp",                                     // 03 Atomic Habits
  "how-to-win-the-premier-league.webp",                     // 04 How to Win the Premier League
  "beyer-on-speed-new-strategies-for-racetrack-betting.jpg",// 05 Beyer On Speed
  "inside-the-black-box.webp",                              // 06 Inside the Black Box
  "superforecasting.webp",                                  // 07 Superforecasting
  "meditations.jpeg",                                       // 08 Meditations
];

async function main() {
  const jerseyBuffers = [];
  for (const j of JERSEYS) {
    const svg = Buffer.from(buildJerseySvg(j));
    const pngPath = path.join(BLENDER_JERSEYS, `${j.id}.png`);
    const webpPath = path.join(PUBLIC_JERSEYS, `${j.id}.webp`);
    await sharp(svg).png({ compressionLevel: 7 }).toFile(pngPath);
    await sharp(svg).webp({ quality: 90 }).toFile(webpPath);
    jerseyBuffers.push(await sharp(svg).resize(440, 550).toBuffer());
    console.log(`[Jersey] Wrote ${webpPath} & ${pngPath}`);
  }

  // Stitch 4-up high-res kit art preview for Gate C review
  const pad = 20;
  const headerH = 56;
  const totalW = pad + 4 * (440 + pad);
  const totalH = headerH + pad + 550 + pad;
  const headerSvg = Buffer.from(
    `<svg width="${totalW}" height="${headerH}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#161412"/>
      <rect width="4" height="${headerH}" fill="#d97757"/>
      <text x="20" y="36" font-family="Inter, sans-serif" font-size="20" font-weight="600" fill="#f0eee6">Gate C — High-Res Framed Kit Art (public/jerseys/*.webp · drop-in replaceable)</text>
    </svg>`,
  );
  const comps = [{ input: headerSvg, top: 0, left: 0 }];
  for (let i = 0; i < 4; i += 1) {
    comps.push({ input: jerseyBuffers[i], top: headerH + pad, left: pad + i * (440 + pad) });
  }
  await sharp({
    create: { width: totalW, height: totalH, channels: 4, background: { r: 16, g: 14, b: 12, alpha: 1 } },
  })
    .composite(comps)
    .png({ compressionLevel: 8 })
    .toFile(path.join(GATE_C_DIR, "jersey-kit-art.png"));
  console.log("Wrote docs/previews/gate-c-jerseys-books/jersey-kit-art.png");

  // Cache real book covers as PNGs for Blender Cycles
  const publicBooks = path.resolve("public/books");
  for (let i = 0; i < FEATURED_BOOK_FILES.length; i += 1) {
    const src = path.join(publicBooks, FEATURED_BOOK_FILES[i]);
    const dest = path.join(BLENDER_BOOKS, `book_item_${String(i + 1).padStart(2, "0")}.png`);
    await sharp(src).resize(420, 620, { fit: "cover" }).png().toFile(dest);
  }
  console.log("Cached 8 real featured book covers in blender/assets/book_covers/");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
