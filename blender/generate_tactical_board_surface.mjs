#!/usr/bin/env node
/**
 * Generates `blender/assets/tactical_board_surface.png` (1024x680) for Cycles:
 * a deep matte chalkboard/slate-forest football pitch with subtle chalk grain
 * and crisp thin off-white pitch markings.
 */

import path from "node:path";
import sharp from "sharp";

const OUT_PATH = path.resolve("blender/assets/tactical_board_surface.png");
const W = 1024;
const H = 680;

const padX = 56;
const padY = 44;
const pitchW = W - padX * 2;
const pitchH = H - padY * 2;
const midX = W / 2;
const midY = H / 2;

const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="vignette" cx="50%" cy="50%" r="72%">
      <stop offset="0%" stop-color="#182b21"/>
      <stop offset="70%" stop-color="#13221a"/>
      <stop offset="100%" stop-color="#0d1812"/>
    </radialGradient>
    <filter id="chalkNoise" x="0%" y="0%" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="4" stitchTiles="stitch" result="noise"/>
      <feColorMatrix type="matrix" values="0 0 0 0 0.7  0 0 0 0 0.8  0 0 0 0 0.72  0 0 0 0.055 0" in="noise" result="tinted"/>
    </filter>
  </defs>

  <!-- Deep matte chalkboard-green base -->
  <rect width="${W}" height="${H}" fill="url(#vignette)"/>

  <!-- Subtle alternating mown-turf / chalk bands -->
  ${Array.from({ length: 10 }, (_, i) => {
    const bw = pitchW / 10;
    const x = padX + i * bw;
    return i % 2 === 0
      ? `<rect x="${x}" y="${padY}" width="${bw}" height="${pitchH}" fill="rgba(255,255,255,0.018)"/>`
      : "";
  }).join("\n  ")}

  <!-- Subtle chalk grain overlay -->
  <rect width="${W}" height="${H}" filter="url(#chalkNoise)"/>

  <!-- Crisp thin off-white chalk pitch markings -->
  <g stroke="rgba(236, 232, 220, 0.72)" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <!-- Outer touchline & goal lines -->
    <rect x="${padX}" y="${padY}" width="${pitchW}" height="${pitchH}"/>
    <!-- Halfway line & center circle -->
    <line x1="${midX}" y1="${padY}" x2="${midX}" y2="${padY + pitchH}"/>
    <circle cx="${midX}" cy="${midY}" r="74"/>
    <circle cx="${midX}" cy="${midY}" r="3.5" fill="rgba(236, 232, 220, 0.75)"/>

    <!-- Left penalty area & 6-yard box -->
    <rect x="${padX}" y="${midY - 152}" width="136" height="304"/>
    <rect x="${padX}" y="${midY - 70}" width="48" height="140"/>
    <circle cx="${padX + 96}" cy="${midY}" r="3" fill="rgba(236, 232, 220, 0.75)"/>
    <path d="M ${padX + 136} ${midY - 56} A 72 72 0 0 1 ${padX + 136} ${midY + 56}"/>

    <!-- Right penalty area & 6-yard box -->
    <rect x="${padX + pitchW - 136}" y="${midY - 152}" width="136" height="304"/>
    <rect x="${padX + pitchW - 48}" y="${midY - 70}" width="48" height="140"/>
    <circle cx="${padX + pitchW - 96}" cy="${midY}" r="3" fill="rgba(236, 232, 220, 0.75)"/>
    <path d="M ${padX + pitchW - 136} ${midY - 56} A 72 72 0 0 0 ${padX + pitchW - 136} ${midY + 56}"/>

    <!-- Corner arcs -->
    <path d="M ${padX} ${padY + 18} A 18 18 0 0 0 ${padX + 18} ${padY}"/>
    <path d="M ${padX + pitchW - 18} ${padY} A 18 18 0 0 0 ${padX + pitchW} ${padY + 18}"/>
    <path d="M ${padX} ${padY + pitchH - 18} A 18 18 0 0 1 ${padX + 18} ${padY + pitchH}"/>
    <path d="M ${padX + pitchW - 18} ${padY + pitchH} A 18 18 0 0 1 ${padX + pitchW} ${padY + pitchH - 18}"/>
  </g>
</svg>`;

await sharp(Buffer.from(svg)).png({ compressionLevel: 8 }).toFile(OUT_PATH);
console.log("Wrote tactical board surface:", OUT_PATH);
