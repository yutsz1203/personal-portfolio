import * as THREE from "three";

import { projects } from "@/content/projects";
import type { Project } from "@/content/types";

interface MatchdayFixture {
  comp: string;
  home: string;
  away: string;
  kickoffUtc: string;
  market1x2: [number, number, number];
  fairProb: [number, number, number];
  ahLine: string;
  ahOdds: [number, number];
  xg: [number, number];
  edgePct: number;
  pick: string;
}

interface MatchdayFeed {
  updatedUtc: string;
  modelMetrics: {
    clv: string;
    brier: string;
    logLoss: string;
    kelly: string;
  };
  fixtures: MatchdayFixture[];
}

const FALLBACK_FEED: MatchdayFeed = {
  updatedUtc: "2026-12-18T12:00:00Z",
  modelMetrics: {
    clv: "+2.84%",
    brier: "0.1842",
    logLoss: "0.9412",
    kelly: "0.25x",
  },
  fixtures: [
    {
      comp: "EPL",
      home: "CHE",
      away: "ARS",
      kickoffUtc: "20:00",
      market1x2: [2.18, 3.42, 3.28],
      fairProb: [44.6, 27.0, 28.4],
      ahLine: "-0.25",
      ahOdds: [1.91, 1.97],
      xg: [1.84, 1.21],
      edgePct: 3.4,
      pick: "CHE -0.25",
    },
    {
      comp: "UCL",
      home: "BAY",
      away: "INT",
      kickoffUtc: "20:00",
      market1x2: [1.76, 3.88, 4.35],
      fairProb: [54.9, 20.2, 24.9],
      ahLine: "-0.75",
      ahOdds: [1.96, 1.92],
      xg: [2.12, 1.08],
      edgePct: 1.8,
      pick: "BAY -0.75",
    },
    {
      comp: "HKPL",
      home: "KIT",
      away: "LEE",
      kickoffUtc: "19:30",
      market1x2: [1.94, 3.48, 3.65],
      fairProb: [49.4, 23.1, 27.5],
      ahLine: "-0.5",
      ahOdds: [1.94, 1.94],
      xg: [1.92, 1.16],
      edgePct: 2.9,
      pick: "KIT -0.5",
    },
  ],
};

export interface ProgrammeEntry {
  index: number;
  project: Project;
  obj: THREE.Object3D;
  basePos: THREE.Vector3;
  baseQuat: THREE.Quaternion;
  hoverOffset: number;
  selectProgress: number;
}

interface HitRegion {
  x: number;
  y: number;
  w: number;
  h: number;
  onClick: () => void;
}

const PROGRAMME_ACCENTS = [
  "#d97757",
  "#3b82c4",
  "#3f946d",
  "#d4a64a",
  "#9c3b46",
  "#6b7b8c",
] as const;

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const out: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
    } else {
      if (line) out.push(line);
      line = w;
    }
  }
  if (line) out.push(line);
  return out;
}

export interface TradingMonitorsController {
  ultrawideTexture: THREE.CanvasTexture;
  verticalTexture: THREE.CanvasTexture;
  programmeProjects: readonly Project[];
  registerProgrammeMesh: (index: number, obj: THREE.Object3D) => void;
  getSelectedIndex: () => number | null;
  selectProgramme: (index: number | null) => void;
  selectByProjectSlug: (slug: string) => void;
  cycleProgramme: (dir: -1 | 1) => void;
  cycleSlide: (dir: -1 | 1) => void;
  activatePrimaryLink: () => void;
  setHoveredProgramme: (index: number | null) => void;
  handleUltrawideUvClick: (u: number, v: number) => boolean;
  handleVerticalUvClick: (u: number, v: number) => boolean;
  update: (isReducedMotion: boolean) => void;
  dispose: () => void;
}

export function createTradingMonitorsController(): TradingMonitorsController {
  const programmeProjects = projects.slice(0, 6);

  const uwW = 1280;
  const uwH = 560;
  const uwCanvas = document.createElement("canvas");
  uwCanvas.width = uwW;
  uwCanvas.height = uwH;
  const uwCtx = uwCanvas.getContext("2d")!;
  const uwTex = new THREE.CanvasTexture(uwCanvas);
  uwTex.flipY = false;
  uwTex.colorSpace = THREE.SRGBColorSpace;
  uwTex.anisotropy = 4;

  const vtW = 640;
  const vtH = 1072;
  const vtCanvas = document.createElement("canvas");
  vtCanvas.width = vtW;
  vtCanvas.height = vtH;
  const vtCtx = vtCanvas.getContext("2d")!;
  const vtTex = new THREE.CanvasTexture(vtCanvas);
  vtTex.flipY = false;
  vtTex.colorSpace = THREE.SRGBColorSpace;
  vtTex.anisotropy = 4;

  let feed: MatchdayFeed = FALLBACK_FEED;
  let selectedIdx: number | null = null;
  let hoveredIdx: number | null = null;
  let slideIdx = 0; // 0 = screenshot/showcase, 1 = architecture/metrics
  let uwHitRegions: HitRegion[] = [];
  let vtHitRegions: HitRegion[] = [];
  const entries: ProgrammeEntry[] = [];
  const loadedImages = new Map<string, HTMLImageElement>();
  const coverTextures: THREE.CanvasTexture[] = [];

  if (typeof window !== "undefined") {
    fetch("/data/matchday.json")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: MatchdayFeed | null) => {
        if (data && Array.isArray(data.fixtures) && data.fixtures.length > 0) {
          feed = data;
          redrawAll();
        }
      })
      .catch(() => {});
  }

  function ensureProjectImage(project: Project): HTMLImageElement | null {
    if (!project.image?.src) return null;
    const cached = loadedImages.get(project.slug);
    if (cached) return cached.complete && cached.naturalWidth > 0 ? cached : null;
    if (typeof Image === "undefined") return null;
    const img = new Image();
    img.src = project.image.src;
    img.onload = () => redrawAll();
    loadedImages.set(project.slug, img);
    return null;
  }

  function createProgrammeCoverTexture(
    idx: number,
    project: Project,
  ): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 320;
    const g = c.getContext("2d")!;

    g.fillStyle = "#1a1816";
    g.fillRect(0, 0, 256, 320);

    const accent = PROGRAMME_ACCENTS[idx % PROGRAMME_ACCENTS.length];
    g.fillStyle = accent;
    g.fillRect(0, 0, 256, 28);
    g.fillRect(0, 298, 256, 22);

    g.fillStyle = "#f0eee6";
    g.font = "700 22px ui-monospace, SFMono-Regular, Menlo, monospace";
    g.fillText(`NO. ${String(idx + 1).padStart(2, "0")}`, 18, 68);

    g.strokeStyle = "rgba(240, 238, 230, 0.22)";
    g.lineWidth = 2;
    g.strokeRect(16, 86, 224, 190);

    g.fillStyle = "#f0eee6";
    g.font = "700 20px Georgia, serif";
    const titleLines = wrapLines(g, project.name, 196).slice(0, 3);
    titleLines.forEach((line, li) => {
      g.fillText(line, 28, 128 + li * 28);
    });

    g.fillStyle = "#b6afa1";
    g.font = "500 13px ui-monospace, SFMono-Regular, Menlo, monospace";
    g.fillText(project.tech.slice(0, 3).join(" · "), 28, 252);

    const tex = new THREE.CanvasTexture(c);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    coverTextures.push(tex);
    return tex;
  }

  function redrawUltrawide(): void {
    uwHitRegions = [];
    uwCtx.fillStyle = "#0b0f14";
    uwCtx.fillRect(0, 0, uwW, uwH);

    // Header chrome
    uwCtx.fillStyle = "#131922";
    uwCtx.fillRect(0, 0, uwW, 54);
    uwCtx.fillStyle = "rgba(240, 238, 230, 0.1)";
    uwCtx.fillRect(0, 53, uwW, 1);

    if (selectedIdx === null) {
      // IDLE: Live Matchday xG & Quant Pricing Dashboard
      uwCtx.fillStyle = "#3f946d";
      uwCtx.beginPath();
      uwCtx.arc(28, 27, 5, 0, Math.PI * 2);
      uwCtx.fill();

      uwCtx.fillStyle = "#f0eee6";
      uwCtx.font = "600 16px ui-monospace, SFMono-Regular, Menlo, monospace";
      uwCtx.fillText(
        "TRADING DESK // LIVE MATCHDAY xG & MODEL TELEMETRY",
        46,
        32,
      );

      uwCtx.fillStyle = "#8a96a3";
      uwCtx.font = "500 14px ui-monospace, SFMono-Regular, Menlo, monospace";
      uwCtx.fillText(
        "CLICK A PROGRAMME DOSSIER OR PRESS ↑↓ TO INSPECT PROJECTS",
        uwW - 510,
        32,
      );

      // Left column: Model KPI cards
      const metrics = [
        { k: "CLOSING CLV", v: feed.modelMetrics.clv, c: "#76d1a5" },
        { k: "BRIER SCORE", v: feed.modelMetrics.brier, c: "#f0eee6" },
        { k: "LOG-LOSS", v: feed.modelMetrics.logLoss, c: "#e0a96d" },
        { k: "KELLY FRAC", v: feed.modelMetrics.kelly, c: "#d97757" },
      ];
      metrics.forEach((m, i) => {
        const mx = 32 + i * 308;
        uwCtx.fillStyle = "#141b24";
        uwCtx.strokeStyle = "rgba(240, 238, 230, 0.10)";
        uwCtx.beginPath();
        uwCtx.roundRect(mx, 74, 290, 96, 10);
        uwCtx.fill();
        uwCtx.stroke();

        uwCtx.fillStyle = "#8a96a3";
        uwCtx.font = "600 13px ui-monospace, SFMono-Regular, Menlo, monospace";
        uwCtx.fillText(m.k, mx + 20, 104);

        uwCtx.fillStyle = m.c;
        uwCtx.font = "700 32px ui-monospace, SFMono-Regular, Menlo, monospace";
        uwCtx.fillText(m.v, mx + 20, 148);
      });

      // Matchday xG Projection Rows + Project Quick-Pick Strip
      uwCtx.fillStyle = "#e0a96d";
      uwCtx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
      uwCtx.fillText("FIXTURE xG PROJECTIONS (BIVARIATE POISSON)", 34, 204);

      feed.fixtures.slice(0, 5).forEach((fx, idx) => {
        const ry = 220 + idx * 54;
        uwCtx.fillStyle = idx % 2 === 0 ? "#121820" : "#0e131a";
        uwCtx.beginPath();
        uwCtx.roundRect(32, ry, 760, 46, 8);
        uwCtx.fill();

        uwCtx.fillStyle = "#8a96a3";
        uwCtx.font = "600 13px ui-monospace, SFMono-Regular, Menlo, monospace";
        uwCtx.fillText(fx.comp, 48, ry + 28);

        uwCtx.fillStyle = "#f0eee6";
        uwCtx.font = "700 16px ui-monospace, SFMono-Regular, Menlo, monospace";
        uwCtx.fillText(`${fx.home} vs ${fx.away}`, 112, ry + 28);

        uwCtx.fillStyle = "#76d1a5";
        uwCtx.fillText(
          `xG ${fx.xg[0].toFixed(2)} - ${fx.xg[1].toFixed(2)}`,
          285,
          ry + 28,
        );

        const barW = 190;
        const homeRatio = fx.xg[0] / Math.max(0.01, fx.xg[0] + fx.xg[1]);
        uwCtx.fillStyle = "#1f2a36";
        uwCtx.fillRect(465, ry + 18, barW, 10);
        uwCtx.fillStyle = "#d97757";
        uwCtx.fillRect(465, ry + 18, barW * homeRatio, 10);

        uwCtx.fillStyle = fx.edgePct > 0 ? "#76d1a5" : "#8a96a3";
        uwCtx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
        uwCtx.fillText(
          `${fx.edgePct >= 0 ? "+" : ""}${fx.edgePct.toFixed(1)}%`,
          676,
          ry + 28,
        );
      });

      // Right pane: Clickable Programme Dossier Launcher
      uwCtx.fillStyle = "#e0a96d";
      uwCtx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
      uwCtx.fillText("PROGRAMME RACK DOSSIERS", 820, 204);

      programmeProjects.forEach((proj, i) => {
        const py = 220 + i * 52;
        uwCtx.fillStyle = "#151d27";
        uwCtx.strokeStyle = "rgba(240, 238, 230, 0.12)";
        uwCtx.beginPath();
        uwCtx.roundRect(820, py, 428, 44, 8);
        uwCtx.fill();
        uwCtx.stroke();

        uwCtx.fillStyle = PROGRAMME_ACCENTS[i % PROGRAMME_ACCENTS.length];
        uwCtx.fillRect(820, py, 6, 44);

        uwCtx.fillStyle = "#e0a96d";
        uwCtx.font = "700 13px ui-monospace, SFMono-Regular, Menlo, monospace";
        uwCtx.fillText(String(i + 1).padStart(2, "0"), 838, py + 27);

        uwCtx.fillStyle = "#f0eee6";
        uwCtx.font = "600 15px system-ui, -apple-system, sans-serif";
        uwCtx.fillText(proj.name.slice(0, 34), 872, py + 27);

        uwHitRegions.push({
          x: 820,
          y: py,
          w: 428,
          h: 44,
          onClick: () => selectProgramme(i),
        });
      });
    } else {
      // ACTIVE PROJECT SHOWCASE
      const proj = programmeProjects[selectedIdx];
      const accent = PROGRAMME_ACCENTS[selectedIdx % PROGRAMME_ACCENTS.length];

      uwCtx.fillStyle = accent;
      uwCtx.fillRect(26, 15, 8, 24);

      uwCtx.fillStyle = "#f0eee6";
      uwCtx.font = "700 18px ui-monospace, SFMono-Regular, Menlo, monospace";
      uwCtx.fillText(
        `NO. ${String(selectedIdx + 1).padStart(2, "0")} // ${proj.name.toUpperCase()}`,
        46,
        33,
      );

      // Slide Toggle & Back to Idle buttons
      const slideLabel = slideIdx === 0 ? "SLIDE 1/2 · PREVIEW" : "SLIDE 2/2 · SPECS";
      uwCtx.fillStyle = "rgba(240, 238, 230, 0.10)";
      uwCtx.beginPath();
      uwCtx.roundRect(uwW - 332, 11, 180, 32, 8);
      uwCtx.fill();
      uwCtx.fillStyle = "#f0eee6";
      uwCtx.font = "600 13px ui-monospace, SFMono-Regular, Menlo, monospace";
      uwCtx.fillText(slideLabel, uwW - 318, 32);
      uwHitRegions.push({
        x: uwW - 332,
        y: 11,
        w: 180,
        h: 32,
        onClick: () => cycleSlide(1),
      });

      uwCtx.fillStyle = "rgba(217, 119, 87, 0.22)";
      uwCtx.beginPath();
      uwCtx.roundRect(uwW - 140, 11, 114, 32, 8);
      uwCtx.fill();
      uwCtx.fillStyle = "#e0a96d";
      uwCtx.fillText("0 · LIVE ODDS", uwW - 128, 32);
      uwHitRegions.push({
        x: uwW - 140,
        y: 11,
        w: 114,
        h: 32,
        onClick: () => selectProgramme(null),
      });

      const img = ensureProjectImage(proj);
      if (slideIdx === 0 && img) {
        // Draw crisp framed project screenshot
        const boxX = 36;
        const boxY = 72;
        const boxW = 790;
        const boxH = 460;
        uwCtx.fillStyle = "#121820";
        uwCtx.strokeStyle = "rgba(240, 238, 230, 0.14)";
        uwCtx.beginPath();
        uwCtx.roundRect(boxX, boxY, boxW, boxH, 10);
        uwCtx.fill();
        uwCtx.stroke();

        const scale = Math.min((boxW - 16) / img.width, (boxH - 16) / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        uwCtx.drawImage(
          img,
          boxX + (boxW - dw) / 2,
          boxY + (boxH - dh) / 2,
          dw,
          dh,
        );
      } else {
        // Rich architectural showcase card (also for projects without screenshots or Slide 2)
        uwCtx.fillStyle = "#131a23";
        uwCtx.strokeStyle = "rgba(240, 238, 230, 0.14)";
        uwCtx.beginPath();
        uwCtx.roundRect(36, 72, 790, 460, 12);
        uwCtx.fill();
        uwCtx.stroke();

        uwCtx.fillStyle = accent;
        uwCtx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
        uwCtx.fillText(
          slideIdx === 1 ? "ARCHITECTURE & STACK BREAKDOWN" : "SYSTEM BRIEF",
          64,
          114,
        );

        uwCtx.fillStyle = "#f0eee6";
        uwCtx.font = "700 32px Georgia, serif";
        uwCtx.fillText(proj.name, 64, 160);

        uwCtx.fillStyle = "#d0cabd";
        uwCtx.font = "400 21px Georgia, serif";
        const lines = wrapLines(uwCtx, proj.blurb, 720);
        lines.forEach((l, li) => uwCtx.fillText(l, 64, 210 + li * 32));

        uwCtx.fillStyle = "#8a96a3";
        uwCtx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
        uwCtx.fillText("TECH STACK", 64, 372);

        let tx = 64;
        for (const tech of proj.tech) {
          const tw = uwCtx.measureText(tech).width + 26;
          uwCtx.fillStyle = "rgba(224, 169, 109, 0.14)";
          uwCtx.strokeStyle = "rgba(224, 169, 109, 0.45)";
          uwCtx.beginPath();
          uwCtx.roundRect(tx, 392, tw, 36, 8);
          uwCtx.fill();
          uwCtx.stroke();
          uwCtx.fillStyle = "#f0eee6";
          uwCtx.fillText(tech, tx + 13, 415);
          tx += tw + 10;
        }
      }

      // Right Side Panel on Ultrawide: Summary + Interactive Links
      uwCtx.fillStyle = "#131922";
      uwCtx.strokeStyle = "rgba(240, 238, 230, 0.10)";
      uwCtx.beginPath();
      uwCtx.roundRect(850, 72, 394, 460, 12);
      uwCtx.fill();
      uwCtx.stroke();

      uwCtx.fillStyle = "#e0a96d";
      uwCtx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
      uwCtx.fillText("SUMMARY", 876, 112);

      uwCtx.fillStyle = "#dcd6c9";
      uwCtx.font = "400 18px system-ui, -apple-system, sans-serif";
      const sideLines = wrapLines(uwCtx, proj.blurb, 342).slice(0, 6);
      sideLines.forEach((l, li) => uwCtx.fillText(l, 876, 148 + li * 27));

      // Action buttons
      let btnY = 342;
      if (proj.liveUrl) {
        uwCtx.fillStyle = "#d97757";
        uwCtx.beginPath();
        uwCtx.roundRect(876, btnY, 342, 46, 10);
        uwCtx.fill();
        uwCtx.fillStyle = "#12100e";
        uwCtx.font = "700 15px ui-monospace, SFMono-Regular, Menlo, monospace";
        uwCtx.fillText("OPEN LIVE DEMO ↗", 948, btnY + 29);
        uwHitRegions.push({
          x: 876,
          y: btnY,
          w: 342,
          h: 46,
          onClick: () => window.open(proj.liveUrl, "_blank", "noopener,noreferrer"),
        });
        btnY += 58;
      }

      if (proj.repoUrl) {
        uwCtx.fillStyle = "rgba(240, 238, 230, 0.10)";
        uwCtx.strokeStyle = "rgba(240, 238, 230, 0.22)";
        uwCtx.beginPath();
        uwCtx.roundRect(876, btnY, 342, 46, 10);
        uwCtx.fill();
        uwCtx.stroke();
        uwCtx.fillStyle = "#f0eee6";
        uwCtx.font = "700 15px ui-monospace, SFMono-Regular, Menlo, monospace";
        uwCtx.fillText("VIEW GITHUB REPO ↗", 940, btnY + 29);
        uwHitRegions.push({
          x: 876,
          y: btnY,
          w: 342,
          h: 46,
          onClick: () => window.open(proj.repoUrl, "_blank", "noopener,noreferrer"),
        });
        btnY += 58;
      }

      uwCtx.fillStyle = "rgba(240, 238, 230, 0.06)";
      uwCtx.beginPath();
      uwCtx.roundRect(876, btnY, 342, 42, 10);
      uwCtx.fill();
      uwCtx.fillStyle = "#b6afa1";
      uwCtx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
      uwCtx.fillText("ALL PROJECTS (/projects) ↗", 928, btnY + 26);
      uwHitRegions.push({
        x: 876,
        y: btnY,
        w: 342,
        h: 42,
        onClick: () => window.open("/projects", "_self"),
      });
    }

    uwTex.needsUpdate = true;
  }

  function redrawVertical(): void {
    vtHitRegions = [];
    vtCtx.fillStyle = "#0b0f14";
    vtCtx.fillRect(0, 0, vtW, vtH);

    vtCtx.fillStyle = "#131922";
    vtCtx.fillRect(0, 0, vtW, 64);
    vtCtx.fillStyle = "rgba(240, 238, 230, 0.1)";
    vtCtx.fillRect(0, 63, vtW, 1);

    if (selectedIdx === null) {
      // IDLE: Live 1X2 & Asian Handicap Devig Ladder
      vtCtx.fillStyle = "#e0a96d";
      vtCtx.font = "700 17px ui-monospace, SFMono-Regular, Menlo, monospace";
      vtCtx.fillText("1X2 & ASIAN HANDICAP DEVIG LADDER", 28, 39);

      vtCtx.fillStyle = "#8a96a3";
      vtCtx.font = "600 13px ui-monospace, SFMono-Regular, Menlo, monospace";
      vtCtx.fillText("MATCH", 28, 96);
      vtCtx.fillText("1X2 ODDS", 190, 96);
      vtCtx.fillText("AH LINE", 390, 96);
      vtCtx.fillText("EDGE", 535, 96);

      feed.fixtures.forEach((fx, idx) => {
        const y = 114 + idx * 144;
        vtCtx.fillStyle = "#121821";
        vtCtx.strokeStyle = "rgba(240, 238, 230, 0.10)";
        vtCtx.beginPath();
        vtCtx.roundRect(24, y, vtW - 48, 128, 10);
        vtCtx.fill();
        vtCtx.stroke();

        vtCtx.fillStyle = "#e0a96d";
        vtCtx.font = "600 13px ui-monospace, SFMono-Regular, Menlo, monospace";
        vtCtx.fillText(`${fx.comp} · ${fx.kickoffUtc} UTC`, 42, y + 28);

        vtCtx.fillStyle = "#f0eee6";
        vtCtx.font = "700 22px ui-monospace, SFMono-Regular, Menlo, monospace";
        vtCtx.fillText(`${fx.home} / ${fx.away}`, 42, y + 60);

        // 1X2 odds & fair probs
        vtCtx.fillStyle = "#c7c1b4";
        vtCtx.font = "600 16px ui-monospace, SFMono-Regular, Menlo, monospace";
        vtCtx.fillText(
          `${fx.market1x2[0].toFixed(2)}  ${fx.market1x2[1].toFixed(2)}  ${fx.market1x2[2].toFixed(2)}`,
          190,
          y + 58,
        );
        vtCtx.fillStyle = "#7b8794";
        vtCtx.font = "500 13px ui-monospace, SFMono-Regular, Menlo, monospace";
        vtCtx.fillText(
          `Fair: ${fx.fairProb[0].toFixed(0)}% / ${fx.fairProb[1].toFixed(0)}% / ${fx.fairProb[2].toFixed(0)}%`,
          190,
          y + 84,
        );

        // AH line
        vtCtx.fillStyle = "#f0eee6";
        vtCtx.font = "600 15px ui-monospace, SFMono-Regular, Menlo, monospace";
        vtCtx.fillText(fx.ahLine, 396, y + 58);
        vtCtx.fillStyle = "#8a96a3";
        vtCtx.font = "500 13px ui-monospace, SFMono-Regular, Menlo, monospace";
        vtCtx.fillText(
          `${fx.ahOdds[0].toFixed(2)} / ${fx.ahOdds[1].toFixed(2)}`,
          380,
          y + 84,
        );

        // Edge pill
        const positive = fx.edgePct > 0;
        vtCtx.fillStyle = positive
          ? "rgba(63, 148, 109, 0.24)"
          : "rgba(138, 150, 163, 0.14)";
        vtCtx.beginPath();
        vtCtx.roundRect(505, y + 36, 94, 34, 8);
        vtCtx.fill();
        vtCtx.fillStyle = positive ? "#76d1a5" : "#8a96a3";
        vtCtx.font = "700 15px ui-monospace, SFMono-Regular, Menlo, monospace";
        vtCtx.fillText(
          `${fx.edgePct >= 0 ? "+" : ""}${fx.edgePct.toFixed(1)}%`,
          522,
          y + 59,
        );

        vtCtx.fillStyle = "#d97757";
        vtCtx.font = "600 13px ui-monospace, SFMono-Regular, Menlo, monospace";
        vtCtx.fillText(`SIGNAL: ${fx.pick}`, 42, y + 109);
      });

      vtCtx.fillStyle = "#7b8794";
      vtCtx.font = "500 13px ui-monospace, SFMono-Regular, Menlo, monospace";
      vtCtx.fillText("FEED: /data/matchday.json · POWER DEVIG ENGINE", 28, vtH - 28);
    } else {
      // ACTIVE PROJECT SCOUTING SHEET
      const proj = programmeProjects[selectedIdx];
      const accent = PROGRAMME_ACCENTS[selectedIdx % PROGRAMME_ACCENTS.length];

      vtCtx.fillStyle = "#e0a96d";
      vtCtx.font = "700 16px ui-monospace, SFMono-Regular, Menlo, monospace";
      vtCtx.fillText(
        `SCOUTING SHEET // DOSSIER NO. ${String(selectedIdx + 1).padStart(2, "0")}`,
        28,
        39,
      );

      vtCtx.fillStyle = accent;
      vtCtx.fillRect(28, 86, 84, 6);

      vtCtx.fillStyle = "#f0eee6";
      vtCtx.font = "700 32px Georgia, serif";
      const titleLines = wrapLines(vtCtx, proj.name, vtW - 56);
      let cy = 132;
      for (const l of titleLines) {
        vtCtx.fillText(l, 28, cy);
        cy += 40;
      }

      cy += 10;
      vtCtx.fillStyle = "#b6afa1";
      vtCtx.font = "400 20px system-ui, -apple-system, sans-serif";
      const blurbLines = wrapLines(vtCtx, proj.blurb, vtW - 56);
      for (const l of blurbLines) {
        vtCtx.fillText(l, 28, cy);
        cy += 30;
      }

      cy += 24;
      vtCtx.fillStyle = "#e0a96d";
      vtCtx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
      vtCtx.fillText("TECHNICAL STACK", 28, cy);
      cy += 22;

      let sx = 28;
      vtCtx.font = "600 15px ui-monospace, SFMono-Regular, Menlo, monospace";
      for (const t of proj.tech) {
        const tw = vtCtx.measureText(t).width + 26;
        if (sx + tw > vtW - 28) {
          sx = 28;
          cy += 46;
        }
        vtCtx.fillStyle = "#171f29";
        vtCtx.strokeStyle = "rgba(240, 238, 230, 0.16)";
        vtCtx.beginPath();
        vtCtx.roundRect(sx, cy, tw, 36, 8);
        vtCtx.fill();
        vtCtx.stroke();
        vtCtx.fillStyle = "#f0eee6";
        vtCtx.fillText(t, sx + 13, cy + 23);
        sx += tw + 10;
      }

      cy += 76;
      vtCtx.fillStyle = "#e0a96d";
      vtCtx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
      vtCtx.fillText("OTHER DOSSIERS IN RACK", 28, cy);
      cy += 18;

      programmeProjects.forEach((p, idx) => {
        const ry = cy + idx * 54;
        const active = idx === selectedIdx;
        vtCtx.fillStyle = active ? "rgba(217, 119, 87, 0.20)" : "#131922";
        vtCtx.strokeStyle = active ? "#d97757" : "rgba(240, 238, 230, 0.10)";
        vtCtx.beginPath();
        vtCtx.roundRect(28, ry, vtW - 56, 44, 8);
        vtCtx.fill();
        vtCtx.stroke();

        vtCtx.fillStyle = active ? "#e0a96d" : "#8a96a3";
        vtCtx.font = "700 14px ui-monospace, SFMono-Regular, Menlo, monospace";
        vtCtx.fillText(String(idx + 1).padStart(2, "0"), 44, ry + 27);

        vtCtx.fillStyle = "#f0eee6";
        vtCtx.font = "600 16px system-ui, -apple-system, sans-serif";
        vtCtx.fillText(p.name, 78, ry + 27);

        vtHitRegions.push({
          x: 28,
          y: ry,
          w: vtW - 56,
          h: 44,
          onClick: () => selectProgramme(idx === selectedIdx ? null : idx),
        });
      });
    }

    vtTex.needsUpdate = true;
  }

  function redrawAll(): void {
    redrawUltrawide();
    redrawVertical();
  }

  function selectProgramme(index: number | null): void {
    selectedIdx =
      index === null
        ? null
        : THREE.MathUtils.clamp(index, 0, programmeProjects.length - 1);
    slideIdx = 0;
    redrawAll();
  }

  function cycleProgramme(dir: -1 | 1): void {
    if (selectedIdx === null) {
      selectProgramme(dir === 1 ? 0 : programmeProjects.length - 1);
    } else {
      const next =
        (selectedIdx + dir + programmeProjects.length) %
        programmeProjects.length;
      selectProgramme(next);
    }
  }

  function cycleSlide(dir: -1 | 1): void {
    if (selectedIdx === null) return;
    slideIdx = (slideIdx + dir + 2) % 2;
    redrawUltrawide();
  }

  redrawAll();

  return {
    ultrawideTexture: uwTex,
    verticalTexture: vtTex,
    programmeProjects,
    registerProgrammeMesh: (index: number, obj: THREE.Object3D) => {
      const proj = programmeProjects[index];
      if (!proj) return;
      if (obj instanceof THREE.Mesh) {
        const tex = createProgrammeCoverTexture(index, proj);
        obj.material = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.48,
          metalness: 0.05,
        });
      }
      entries.push({
        index,
        project: proj,
        obj,
        basePos: obj.position.clone(),
        baseQuat: obj.quaternion.clone(),
        hoverOffset: 0,
        selectProgress: 0,
      });
    },
    getSelectedIndex: () => selectedIdx,
    selectProgramme,
    selectByProjectSlug: (slug: string) => {
      const idx = programmeProjects.findIndex((p) => p.slug === slug);
      selectProgramme(idx >= 0 ? idx : 0);
    },
    cycleProgramme,
    cycleSlide,
    activatePrimaryLink: () => {
      if (selectedIdx === null) return;
      const proj = programmeProjects[selectedIdx];
      const target = proj.liveUrl || proj.repoUrl || "/projects";
      window.open(
        target,
        target.startsWith("/") ? "_self" : "_blank",
        "noopener,noreferrer",
      );
    },
    setHoveredProgramme: (index: number | null) => {
      hoveredIdx = index;
    },
    handleUltrawideUvClick: (u: number, v: number) => {
      const px = u * uwW;
      const py = v * uwH;
      for (const r of uwHitRegions) {
        if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
          r.onClick();
          return true;
        }
      }
      return false;
    },
    handleVerticalUvClick: (u: number, v: number) => {
      const px = u * vtW;
      const py = v * vtH;
      for (const r of vtHitRegions) {
        if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
          r.onClick();
          return true;
        }
      }
      return false;
    },
    update: (isReducedMotion: boolean) => {
      const lerp = isReducedMotion ? 1 : 0.14;
      for (const entry of entries) {
        const isSelected = selectedIdx === entry.index;
        const isHovered = hoveredIdx === entry.index && !isSelected;

        entry.hoverOffset += ((isHovered ? 1 : 0) - entry.hoverOffset) * lerp;
        entry.selectProgress +=
          ((isSelected ? 1 : 0) - entry.selectProgress) * lerp;

        const liftY =
          entry.hoverOffset * 0.025 + entry.selectProgress * 0.042;
        const pullZ = entry.selectProgress * 0.068;
        const pullX = entry.selectProgress * -0.012;

        entry.obj.position.set(
          entry.basePos.x + pullX,
          entry.basePos.y + liftY,
          entry.basePos.z + pullZ,
        );

        const targetQuat = entry.baseQuat.clone();
        if (entry.selectProgress > 0.001) {
          const tilt = new THREE.Quaternion().setFromAxisAngle(
            new THREE.Vector3(1, 0, 0),
            0.22 * entry.selectProgress,
          );
          targetQuat.multiply(tilt);
        }
        entry.obj.quaternion.copy(targetQuat);
      }
    },
    dispose: () => {
      uwTex.dispose();
      vtTex.dispose();
      for (const t of coverTextures) t.dispose();
    },
  };
}
