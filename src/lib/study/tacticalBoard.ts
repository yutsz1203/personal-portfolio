import * as THREE from "three";

export type TacticalFormationId =
  | "overview"
  | "experience"
  | "education"
  | "skills-attack"
  | "skills-midfield"
  | "skills-defense";

export interface PuckTarget {
  x: number;
  y: number;
  active: boolean;
}

interface PassArrow {
  from: number;
  to: number;
  curve: number;
}

interface FormationSpec {
  label: string;
  shapeName: string;
  // Normalized coords in [-0.5, +0.5] across pitch length (u) & width (v)
  pucks: Array<{ u: number; v: number; active: boolean }>;
  arrows: PassArrow[];
}

// Local Tactical_Board_Surface plane size in meters (must match blender/gate_c_scene.py)
const BOARD_W = 0.34;
const BOARD_H = 0.23;

const FORMATIONS: Record<TacticalFormationId, FormationSpec> = {
  overview: {
    label: "4-3-3 · STUDY OVERVIEW",
    shapeName: "4-3-3",
    pucks: [
      { u: -0.41, v: 0.0, active: true },
      { u: -0.23, v: -0.31, active: false },
      { u: -0.25, v: -0.11, active: false },
      { u: -0.25, v: 0.11, active: false },
      { u: -0.23, v: 0.31, active: false },
      { u: -0.04, v: 0.0, active: true },
      { u: 0.06, v: -0.21, active: true },
      { u: 0.06, v: 0.21, active: true },
      { u: 0.27, v: -0.29, active: false },
      { u: 0.33, v: 0.0, active: true },
      { u: 0.27, v: 0.29, active: false },
    ],
    arrows: [
      { from: 5, to: 7, curve: 0.03 },
      { from: 7, to: 10, curve: 0.04 },
      { from: 10, to: 9, curve: -0.03 },
    ],
  },
  experience: {
    label: "4-2-3-1 · MATCH LOG & CLUBS",
    shapeName: "4-2-3-1",
    pucks: [
      { u: -0.41, v: 0.0, active: true },
      { u: -0.25, v: -0.31, active: false },
      { u: -0.27, v: -0.11, active: false },
      { u: -0.27, v: 0.11, active: false },
      { u: -0.25, v: 0.31, active: false },
      { u: -0.09, v: -0.13, active: true },
      { u: -0.09, v: 0.13, active: true },
      { u: 0.12, v: -0.28, active: true },
      { u: 0.14, v: 0.0, active: true },
      { u: 0.12, v: 0.28, active: true },
      { u: 0.34, v: 0.0, active: true },
    ],
    arrows: [
      { from: 5, to: 8, curve: -0.03 },
      { from: 8, to: 10, curve: 0.02 },
      { from: 6, to: 9, curve: 0.04 },
    ],
  },
  education: {
    label: "3-5-2 · ACADEMY & LOAN",
    shapeName: "3-5-2",
    pucks: [
      { u: -0.41, v: 0.0, active: true },
      { u: -0.25, v: -0.22, active: true },
      { u: -0.27, v: 0.0, active: true },
      { u: -0.25, v: 0.22, active: true },
      { u: -0.02, v: -0.34, active: false },
      { u: -0.05, v: -0.12, active: true },
      { u: -0.05, v: 0.12, active: true },
      { u: -0.02, v: 0.34, active: false },
      { u: 0.14, v: 0.0, active: true },
      { u: 0.31, v: -0.14, active: true },
      { u: 0.31, v: 0.14, active: true },
    ],
    arrows: [
      { from: 2, to: 5, curve: -0.03 },
      { from: 5, to: 8, curve: 0.03 },
      { from: 8, to: 9, curve: -0.03 },
    ],
  },
  "skills-attack": {
    label: "FINAL THIRD · DATA & ML",
    shapeName: "4-3-3 ATTACK",
    pucks: [
      { u: -0.41, v: 0.0, active: false },
      { u: -0.18, v: -0.32, active: false },
      { u: -0.20, v: -0.12, active: false },
      { u: -0.20, v: 0.12, active: false },
      { u: -0.18, v: 0.32, active: false },
      { u: 0.02, v: 0.0, active: false },
      { u: 0.12, v: -0.20, active: true },
      { u: 0.12, v: 0.20, active: true },
      { u: 0.32, v: -0.25, active: true },
      { u: 0.37, v: 0.0, active: true },
      { u: 0.32, v: 0.25, active: true },
    ],
    arrows: [
      { from: 6, to: 8, curve: -0.04 },
      { from: 7, to: 10, curve: 0.04 },
      { from: 8, to: 9, curve: 0.03 },
    ],
  },
  "skills-midfield": {
    label: "MIDFIELD · CODE & WEB",
    shapeName: "4-4-2 DIAMOND",
    pucks: [
      { u: -0.41, v: 0.0, active: false },
      { u: -0.26, v: -0.30, active: false },
      { u: -0.28, v: -0.10, active: false },
      { u: -0.28, v: 0.10, active: false },
      { u: -0.26, v: 0.30, active: false },
      { u: -0.08, v: 0.0, active: true },
      { u: 0.03, v: -0.22, active: true },
      { u: 0.03, v: 0.22, active: true },
      { u: 0.15, v: 0.0, active: true },
      { u: 0.31, v: -0.15, active: false },
      { u: 0.31, v: 0.15, active: false },
    ],
    arrows: [
      { from: 5, to: 6, curve: -0.04 },
      { from: 5, to: 7, curve: 0.04 },
      { from: 6, to: 8, curve: -0.03 },
      { from: 7, to: 8, curve: 0.03 },
    ],
  },
  "skills-defense": {
    label: "BACKLINE · DATA & INFRA",
    shapeName: "5-3-2 BLOCK",
    pucks: [
      { u: -0.41, v: 0.0, active: true },
      { u: -0.24, v: -0.33, active: true },
      { u: -0.28, v: -0.17, active: true },
      { u: -0.29, v: 0.0, active: true },
      { u: -0.28, v: 0.17, active: true },
      { u: -0.24, v: 0.33, active: true },
      { u: -0.04, v: -0.18, active: false },
      { u: -0.06, v: 0.0, active: false },
      { u: -0.04, v: 0.18, active: false },
      { u: 0.24, v: -0.14, active: false },
      { u: 0.24, v: 0.14, active: false },
    ],
    arrows: [
      { from: 0, to: 2, curve: -0.02 },
      { from: 3, to: 7, curve: 0.02 },
      { from: 4, to: 8, curve: 0.03 },
    ],
  },
};

export interface TacticalBoardController {
  texture: THREE.CanvasTexture;
  setFormation: (id: TacticalFormationId, nowSec: number) => void;
  getPuckTargets: (id: TacticalFormationId) => PuckTarget[];
  update: (nowSec: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

export function createTacticalBoardController(): TacticalBoardController {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext("2d");

  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  let currentFormation: TacticalFormationId = "overview";
  let transitionStartSec = 0;
  let dirty = true;

  function drawPitch(progress: number): void {
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    const spec = FORMATIONS[currentFormation];

    // Dark slate-emerald matte board surface
    ctx.fillStyle = "#112219";
    ctx.fillRect(0, 0, W, H);

    // Subtle alternating mowed turf bands
    const padX = 28;
    const padTop = 44;
    const padBot = 24;
    const pitchW = W - padX * 2;
    const pitchH = H - padTop - padBot;

    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.08)";
      ctx.fillRect(padX + (pitchW / 8) * i, padTop, pitchW / 8, pitchH);
    }

    // Highlight active zone band
    if (currentFormation === "skills-attack") {
      ctx.fillStyle = "rgba(217, 119, 87, 0.14)";
      ctx.fillRect(padX + pitchW * 0.66, padTop, pitchW * 0.34, pitchH);
    } else if (currentFormation === "skills-midfield") {
      ctx.fillStyle = "rgba(224, 169, 109, 0.12)";
      ctx.fillRect(padX + pitchW * 0.33, padTop, pitchW * 0.34, pitchH);
    } else if (currentFormation === "skills-defense") {
      ctx.fillStyle = "rgba(104, 211, 155, 0.12)";
      ctx.fillRect(padX, padTop, pitchW * 0.34, pitchH);
    }

    // Crisp chalk pitch markings
    ctx.strokeStyle = "rgba(240, 238, 230, 0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(padX, padTop, pitchW, pitchH);

    // Halfway line & center circle
    const midX = padX + pitchW / 2;
    const midY = padTop + pitchH / 2;
    ctx.beginPath();
    ctx.moveTo(midX, padTop);
    ctx.lineTo(midX, padTop + pitchH);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(midX, midY, 44, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "rgba(240, 238, 230, 0.6)";
    ctx.beginPath();
    ctx.arc(midX, midY, 3, 0, Math.PI * 2);
    ctx.fill();

    // Penalty boxes (left & right)
    const boxW = pitchW * 0.16;
    const boxH = pitchH * 0.56;
    ctx.strokeRect(padX, midY - boxH / 2, boxW, boxH);
    ctx.strokeRect(padX + pitchW - boxW, midY - boxH / 2, boxW, boxH);

    const sixW = pitchW * 0.06;
    const sixH = pitchH * 0.28;
    ctx.strokeRect(padX, midY - sixH / 2, sixW, sixH);
    ctx.strokeRect(padX + pitchW - sixW, midY - sixH / 2, sixW, sixH);

    // Top chalkboard header
    ctx.fillStyle = "#e0a96d";
    ctx.font = "700 13px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText(spec.label, padX, 22);

    ctx.fillStyle = "rgba(240, 238, 230, 0.55)";
    ctx.font = "600 11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "right";
    ctx.fillText(spec.shapeName, W - padX, 22);

    // Progressive chalk pass arrows
    ctx.save();
    ctx.strokeStyle = "rgba(224, 169, 109, 0.88)";
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 5]);
    for (const arrow of spec.arrows) {
      const a = spec.pucks[arrow.from];
      const b = spec.pucks[arrow.to];
      if (!a || !b) continue;

      const x1 = padX + (a.u + 0.5) * pitchW;
      const y1 = padTop + (0.5 - a.v) * pitchH;
      const x2 = padX + (b.u + 0.5) * pitchW;
      const y2 = padTop + (0.5 - b.v) * pitchH;

      const ex = THREE.MathUtils.lerp(x1, x2, progress);
      const ey = THREE.MathUtils.lerp(y1, y2, progress);
      const cx = (x1 + x2) * 0.5;
      const cy = (y1 + y2) * 0.5 + arrow.curve * pitchH;

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(
        THREE.MathUtils.lerp(x1, cx, progress),
        THREE.MathUtils.lerp(y1, cy, progress),
        ex,
        ey,
      );
      ctx.stroke();

      if (progress > 0.82) {
        const ang = Math.atan2(ey - cy, ex - cx);
        ctx.save();
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(224, 169, 109, 0.92)";
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - 9 * Math.cos(ang - 0.45), ey - 9 * Math.sin(ang - 0.45));
        ctx.lineTo(ex - 9 * Math.cos(ang + 0.45), ey - 9 * Math.sin(ang + 0.45));
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();

    texture.needsUpdate = true;
  }

  return {
    texture,
    setFormation(id: TacticalFormationId, nowSec: number) {
      if (id === currentFormation && !dirty) return;
      currentFormation = id;
      transitionStartSec = nowSec;
      dirty = true;
    },
    getPuckTargets(id: TacticalFormationId): PuckTarget[] {
      const spec = FORMATIONS[id] ?? FORMATIONS.overview;
      return spec.pucks.map((p) => ({
        x: p.u * (BOARD_W * 0.88),
        y: p.v * (BOARD_H * 0.84),
        active: p.active,
      }));
    },
    update(nowSec: number, reducedMotion: boolean) {
      if (!dirty) return;
      const elapsed = nowSec - transitionStartSec;
      const progress = reducedMotion ? 1 : Math.min(Math.max(elapsed / 0.55, 0), 1);
      drawPitch(progress);
      if (progress >= 1) {
        dirty = false;
      }
    },
    dispose() {
      texture.dispose();
    },
  };
}
