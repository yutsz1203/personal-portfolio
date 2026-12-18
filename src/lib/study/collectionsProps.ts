import * as THREE from "three";

import { BEST_XI_PRESETS, type BestXIPreset } from "@/content/bestXI";
import { jerseys, SCARVES, type JerseyItem, type ScarfItem } from "@/content/jerseys";
import { MATCH_TICKETS, type MatchTicketItem } from "@/content/tickets";

export function createLeftWallJerseyTexture(item: JerseyItem): THREE.CanvasTexture {
  const w = 420;
  const h = 530;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const [primary, secondary, trim] = item.kitColors ?? [
    item.accentColor,
    "#f0eee6",
    "#d4a64a",
  ];

  // Deep shadow-box mount mat
  ctx.fillStyle = "#161412";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(212, 166, 74, 0.35)";
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, w - 44, h - 44);

  // Stylized kit silhouette centered
  ctx.save();
  ctx.translate(w / 2, 220);
  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.moveTo(-78, -120);
  ctx.lineTo(-148, -62);
  ctx.lineTo(-122, -16);
  ctx.lineTo(-80, -48);
  ctx.lineTo(-80, 148);
  ctx.lineTo(80, 148);
  ctx.lineTo(80, -48);
  ctx.lineTo(122, -16);
  ctx.lineTo(148, -62);
  ctx.lineTo(78, -120);
  ctx.lineTo(28, -104);
  ctx.quadraticCurveTo(0, -86, -28, -104);
  ctx.closePath();
  ctx.fill();

  // Chest band & collar trim
  ctx.fillStyle = secondary;
  ctx.fillRect(-80, -18, 160, 34);
  ctx.fillStyle = trim;
  ctx.fillRect(-80, -23, 160, 5);
  ctx.fillRect(-80, 16, 160, 5);

  // Subtle crest badge
  ctx.fillStyle = trim;
  ctx.beginPath();
  ctx.arc(34, -56, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Brass museum plaque at bottom
  ctx.fillStyle = "#221d17";
  ctx.strokeStyle = "#b8904a";
  ctx.lineWidth = 1.5;
  ctx.fillRect(64, 424, w - 128, 62);
  ctx.strokeRect(64, 424, w - 128, 62);

  ctx.fillStyle = "#e0a96d";
  ctx.font = "700 16px Georgia, serif";
  const title = item.clubOrTeam.toUpperCase();
  const tw = ctx.measureText(title).width;
  ctx.fillText(title, (w - tw) / 2, 452);

  ctx.fillStyle = "#b6afa1";
  ctx.font = "500 12px ui-monospace, SFMono-Regular, Menlo, monospace";
  const sub = `${item.kitName}${item.season ? ` · ${item.season}` : ""}`;
  const sw = ctx.measureText(sub).width;
  ctx.fillText(sub, (w - sw) / 2, 473);

  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createScarfTexture(scarf: ScarfItem): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const [c1, c2, c3] = scarf.colors;
  ctx.fillStyle = c1;
  ctx.fillRect(0, 0, w, h);

  // Classic bar scarf stripes
  for (let y = 0; y < h; y += 64) {
    ctx.fillStyle = c2;
    ctx.fillRect(0, y + 20, w, 14);
    ctx.fillStyle = c3;
    ctx.fillRect(0, y + 38, w, 8);
  }

  // Woven club text band
  ctx.fillStyle = "rgba(18, 16, 14, 0.78)";
  ctx.fillRect(0, h / 2 - 44, w, 88);
  ctx.fillStyle = "#f0eee6";
  ctx.font = "700 20px ui-monospace, SFMono-Regular, Menlo, monospace";
  const tw = ctx.measureText(scarf.label).width;
  ctx.fillText(scarf.label, Math.max(12, (w - tw) / 2), h / 2 + 7);

  // Fringe at bottom
  ctx.fillStyle = "#e6dfd1";
  for (let x = 4; x < w; x += 12) {
    ctx.fillRect(x, h - 22, 6, 22);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTicketStubTexture(ticket: MatchTicketItem): THREE.CanvasTexture {
  const w = 512;
  const h = 270;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // Card stock background
  ctx.fillStyle = "#f3ecdc";
  ctx.fillRect(0, 0, w, h);

  // Left accent header bar
  ctx.fillStyle = ticket.accentColor;
  ctx.fillRect(0, 0, w, 54);

  ctx.fillStyle = "#f8f4ec";
  ctx.font = "700 17px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(ticket.competition.toUpperCase(), 22, 34);

  const dw = ctx.measureText(ticket.dateLabel).width;
  ctx.fillText(ticket.dateLabel, w - 22 - dw, 34);

  // Match title
  ctx.fillStyle = "#191715";
  ctx.font = "700 26px Georgia, serif";
  ctx.fillText(ticket.matchTitle, 22, 102);

  ctx.fillStyle = "#5c5449";
  ctx.font = "600 16px system-ui, -apple-system, sans-serif";
  ctx.fillText(`${ticket.stadium} · ${ticket.location}`, 22, 134);

  // Perforated divider line
  ctx.strokeStyle = "rgba(25, 23, 21, 0.28)";
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(22, 168);
  ctx.lineTo(w - 110, 168);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#2b2622";
  ctx.font = "700 14px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(ticket.seatLabel, 22, 206);

  ctx.fillStyle = "#7a7062";
  ctx.font = "500 13px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("ADMIT ONE · MATCHDAY ARCHIVE", 22, 236);

  // Stub barcode on right side
  ctx.fillStyle = "#1d1b18";
  let bx = w - 92;
  for (let i = 0; i < 16; i++) {
    const bw = i % 3 === 0 ? 4 : 2;
    ctx.fillRect(bx, 78, bw, 164);
    bx += bw + (i % 2 === 0 ? 3 : 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export interface TicketStubEntry {
  index: number;
  ticket: MatchTicketItem;
  obj: THREE.Object3D;
  basePos: THREE.Vector3;
  baseQuat: THREE.Quaternion;
  selectProgress: number;
}

export interface TicketPinboardController {
  registerStub: (index: number, obj: THREE.Object3D) => void;
  getSelectedTicket: () => MatchTicketItem | null;
  selectTicket: (index: number | null) => void;
  cycleTicket: (dir: -1 | 1) => void;
  update: (isReducedMotion: boolean) => void;
  dispose: () => void;
}

export function createTicketPinboardController(): TicketPinboardController {
  const entries: TicketStubEntry[] = [];
  const textures: THREE.CanvasTexture[] = [];
  let selectedIdx: number | null = null;

  return {
    registerStub: (index: number, obj: THREE.Object3D) => {
      const ticket = MATCH_TICKETS[index];
      if (!ticket) return;
      const tex = createTicketStubTexture(ticket);
      textures.push(tex);
      if (obj instanceof THREE.Mesh) {
        obj.material = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.72,
          metalness: 0.02,
        });
      }
      entries.push({
        index,
        ticket,
        obj,
        basePos: obj.position.clone(),
        baseQuat: obj.quaternion.clone(),
        selectProgress: 0,
      });
    },
    getSelectedTicket: () =>
      selectedIdx !== null ? (MATCH_TICKETS[selectedIdx] ?? null) : null,
    selectTicket: (index: number | null) => {
      selectedIdx = index;
    },
    cycleTicket: (dir: -1 | 1) => {
      if (selectedIdx === null) {
        selectedIdx = dir === 1 ? 0 : MATCH_TICKETS.length - 1;
      } else {
        selectedIdx =
          (selectedIdx + dir + MATCH_TICKETS.length) % MATCH_TICKETS.length;
      }
    },
    update: (isReducedMotion: boolean) => {
      const lerp = isReducedMotion ? 1 : 0.14;
      for (const e of entries) {
        const target = selectedIdx === e.index ? 1 : 0;
        e.selectProgress += (target - e.selectProgress) * lerp;
        // Pull off wall (-X) and tilt slightly toward camera
        e.obj.position.set(
          e.basePos.x - e.selectProgress * 0.045,
          e.basePos.y + e.selectProgress * 0.012,
          e.basePos.z,
        );
        const targetQuat = e.baseQuat.clone();
        if (e.selectProgress > 0.001) {
          const tilt = new THREE.Quaternion().setFromAxisAngle(
            new THREE.Vector3(0, 1, 0),
            0.12 * e.selectProgress,
          );
          targetQuat.multiply(tilt);
        }
        e.obj.quaternion.copy(targetQuat);
      }
    },
    dispose: () => {
      for (const t of textures) t.dispose();
    },
  };
}

export interface BestXIMagnetEntry {
  index: number;
  obj: THREE.Object3D;
  baseX: number;
  currentZ: number;
  currentY: number;
  selectProgress: number;
}

export interface BestXIBoardController {
  texture: THREE.CanvasTexture;
  registerMagnet: (index: number, obj: THREE.Object3D) => void;
  getPreset: () => BestXIPreset;
  setPresetIndex: (idx: number) => void;
  getSelectedPlayerIndex: () => number | null;
  selectPlayer: (idx: number | null) => void;
  cyclePlayer: (dir: -1 | 1) => void;
  handlePitchUvClick: (u: number, v: number) => boolean;
  update: (isReducedMotion: boolean) => void;
  dispose: () => void;
}

// Right Wall BestXI board world center: X = 2.005, Y = 1.56, Z = 0.08
// Pitch canvas size: 0.94m wide (along Z) × 0.66m tall (along Y)
const BOARD_CENTER_Y = 1.56;
const BOARD_CENTER_Z = 0.08;
const PITCH_SPAN_Z = 0.844;
const PITCH_SPAN_Y = 0.552;

export function createBestXIBoardController(): BestXIBoardController {
  const width = 1024;
  const height = 720;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  let presetIdx = 0;
  let selectedPlayerIdx: number | null = null;
  const magnets: BestXIMagnetEntry[] = [];
  const tabRegions: { x: number; y: number; w: number; h: number; idx: number }[] =
    [];

  function redraw(): void {
    tabRegions.length = 0;
    const preset = BEST_XI_PRESETS[presetIdx];

    // Chalkboard slate background
    ctx.fillStyle = "#111613";
    ctx.fillRect(0, 0, width, height);

    // Subtle board grain/grid
    ctx.strokeStyle = "rgba(224, 169, 109, 0.05)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= width; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    // Header Tabs: [1] ALL-TIME XI | [2] CHELSEA XI
    ctx.fillStyle = "#171d19";
    ctx.fillRect(0, 0, width, 64);

    ctx.fillStyle = "#e0a96d";
    ctx.font = "700 18px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(`MY BEST XI // ${preset.formation}`, 36, 40);

    let tx = width - 416;
    BEST_XI_PRESETS.forEach((p, idx) => {
      const active = idx === presetIdx;
      const bw = 186;
      ctx.fillStyle = active ? "#d97757" : "rgba(240, 238, 230, 0.08)";
      ctx.beginPath();
      ctx.roundRect(tx, 14, bw, 36, 8);
      ctx.fill();

      ctx.fillStyle = active ? "#12100e" : "#c7c1b4";
      ctx.font = "700 14px ui-monospace, SFMono-Regular, Menlo, monospace";
      const lbl = `${idx + 1} · ${p.label}`;
      const lw = ctx.measureText(lbl).width;
      ctx.fillText(lbl, tx + (bw - lw) / 2, 37);

      tabRegions.push({ x: tx, y: 14, w: bw, h: 36, idx });
      tx += bw + 12;
    });

    // Pitch Lines inside [48..976, 86..684]
    const px = 52;
    const py = 86;
    const pw = width - 104;
    const ph = height - 118;

    ctx.strokeStyle = "rgba(216, 180, 114, 0.48)";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(px, py, pw, ph);

    // Halfway line & circle
    ctx.beginPath();
    ctx.moveTo(px + pw / 2, py);
    ctx.lineTo(px + pw / 2, py + ph);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(px + pw / 2, py + ph / 2, 74, 0, Math.PI * 2);
    ctx.stroke();

    // Penalty boxes
    ctx.strokeRect(px, py + ph * 0.22, 134, ph * 0.56);
    ctx.strokeRect(px + pw - 134, py + ph * 0.22, 134, ph * 0.56);
    ctx.strokeRect(px, py + ph * 0.36, 52, ph * 0.28);
    ctx.strokeRect(px + pw - 52, py + ph * 0.36, 52, ph * 0.28);

    // Tactical connecting lines (defenders line, midfield triangle, front three)
    const pts = preset.players.map((pl) => ({
      x: px + (pl.x / 100) * pw,
      y: py + ((100 - pl.y) / 100) * ph,
      pl,
    }));

    ctx.strokeStyle = "rgba(217, 119, 87, 0.35)";
    ctx.setLineDash([7, 7]);
    ctx.lineWidth = 2;
    const links: [number, number][] = [
      [1, 2],
      [2, 3],
      [3, 4],
      [5, 6],
      [5, 7],
      [6, 7],
      [8, 9],
      [9, 10],
    ];
    for (const [a, b] of links) {
      if (!pts[a] || !pts[b]) continue;
      ctx.beginPath();
      ctx.moveTo(pts[a].x, pts[a].y);
      ctx.lineTo(pts[b].x, pts[b].y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Surname + Kit Number labels directly under each magnet position
    pts.forEach((pt, idx) => {
      const selected = idx === selectedPlayerIdx;
      const label = `${pt.pl.number} ${pt.pl.name.toUpperCase()}`;
      ctx.font = "700 14px ui-monospace, SFMono-Regular, Menlo, monospace";
      const tw = ctx.measureText(label).width;
      const lx = pt.x - tw / 2;
      const ly = pt.y + 38;

      ctx.fillStyle = selected
        ? "rgba(217, 119, 87, 0.92)"
        : "rgba(17, 22, 19, 0.84)";
      ctx.beginPath();
      ctx.roundRect(lx - 7, ly - 15, tw + 14, 21, 5);
      ctx.fill();

      ctx.fillStyle = selected ? "#12100e" : "#f0eee6";
      ctx.fillText(label, lx, ly);
    });

    texture.needsUpdate = true;
  }

  redraw();

  return {
    texture,
    registerMagnet: (index: number, obj: THREE.Object3D) => {
      magnets[index] = {
        index,
        obj,
        baseX: obj.position.x,
        currentZ: obj.position.z,
        currentY: obj.position.y,
        selectProgress: 0,
      };
    },
    getPreset: () => BEST_XI_PRESETS[presetIdx],
    setPresetIndex: (idx: number) => {
      presetIdx =
        ((idx % BEST_XI_PRESETS.length) + BEST_XI_PRESETS.length) %
        BEST_XI_PRESETS.length;
      selectedPlayerIdx = 0;
      redraw();
    },
    getSelectedPlayerIndex: () => selectedPlayerIdx,
    selectPlayer: (idx: number | null) => {
      selectedPlayerIdx = idx;
      redraw();
    },
    cyclePlayer: (dir: -1 | 1) => {
      const count = BEST_XI_PRESETS[presetIdx].players.length;
      if (selectedPlayerIdx === null) {
        selectedPlayerIdx = dir === 1 ? 0 : count - 1;
      } else {
        selectedPlayerIdx = (selectedPlayerIdx + dir + count) % count;
      }
      redraw();
    },
    handlePitchUvClick: (u: number, v: number) => {
      const px = u * width;
      const py = v * height;
      for (const r of tabRegions) {
        if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
          presetIdx = r.idx;
          selectedPlayerIdx = 0;
          redraw();
          return true;
        }
      }
      return false;
    },
    update: (isReducedMotion: boolean) => {
      const preset = BEST_XI_PRESETS[presetIdx];
      const lerp = isReducedMotion ? 1 : 0.14;
      for (let i = 0; i < magnets.length; i++) {
        const m = magnets[i];
        const pl = preset.players[i];
        if (!m || !pl) continue;

        // Map pitch x (0..100) to Z (left->right on board), pitch y (0..100) to Y (bottom->top)
        const targetZ =
          BOARD_CENTER_Z + ((pl.x - 50) / 100) * PITCH_SPAN_Z;
        const targetY =
          BOARD_CENTER_Y - 0.025 + ((pl.y - 50) / 100) * PITCH_SPAN_Y;

        m.currentZ += (targetZ - m.currentZ) * lerp;
        m.currentY += (targetY - m.currentY) * lerp;

        const isSel = selectedPlayerIdx === i ? 1 : 0;
        m.selectProgress += (isSel - m.selectProgress) * lerp;

        m.obj.position.set(
          m.baseX - m.selectProgress * 0.016,
          m.currentY,
          m.currentZ,
        );
      }
    },
    dispose: () => {
      texture.dispose();
    },
  };
}

export function createLeftWallTextures(): {
  jerseyTextures: Map<string, THREE.CanvasTexture>;
  scarfTextures: Map<string, THREE.CanvasTexture>;
  dispose: () => void;
} {
  const jerseyTextures = new Map<string, THREE.CanvasTexture>();
  const scarfTextures = new Map<string, THREE.CanvasTexture>();

  for (const j of jerseys) {
    if (j.wallLocation === "left-wall") {
      jerseyTextures.set(j.id, createLeftWallJerseyTexture(j));
    }
  }
  for (const s of SCARVES) {
    scarfTextures.set(s.id, createScarfTexture(s));
  }

  return {
    jerseyTextures,
    scarfTextures,
    dispose: () => {
      for (const t of jerseyTextures.values()) t.dispose();
      for (const t of scarfTextures.values()) t.dispose();
    },
  };
}
