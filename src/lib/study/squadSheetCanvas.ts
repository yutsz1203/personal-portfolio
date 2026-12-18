import * as THREE from "three";

import { projects } from "@/content/projects";
import { skills } from "@/content/skills";

interface HitRegion {
  x: number;
  y: number;
  w: number;
  h: number;
  onClick: () => void;
}

interface FlattenedSkillRow {
  categoryIndex: number;
  categoryLabel: string;
  skillName: string;
  matchingSlugs: { slug: string; name: string }[];
}

function findMatchingProjects(skillName: string): { slug: string; name: string }[] {
  const needle = skillName.toLowerCase();
  const matches = projects.filter((p) =>
    p.tech.some((t) => {
      const tl = t.toLowerCase();
      return (
        tl === needle ||
        tl.includes(needle) ||
        (needle === "next.js" && tl === "next.js") ||
        (needle === "scikit-learn" && tl.includes("scikit")) ||
        (needle === "typescript" && tl.includes("typescript"))
      );
    }),
  );
  if (matches.length > 0) {
    return matches.slice(0, 3).map((p) => ({ slug: p.slug, name: p.name }));
  }
  return [{ slug: projects[0].slug, name: projects[0].name }];
}

export interface SquadSheetController {
  texture: THREE.CanvasTexture;
  getCategoryFilter: () => number; // 0 = ALL, 1..5 = category index
  setCategoryFilter: (tabIdx: number) => void;
  cycleCategory: (dir: -1 | 1) => void;
  moveSkillSelection: (dir: -1 | 1) => void;
  jumpToSelectedProject: () => void;
  handleUvClick: (u: number, v: number) => boolean;
  dispose: () => void;
}

export function createSquadSheetController(
  onJumpToProject: (slug: string) => void,
): SquadSheetController {
  const width = 768;
  const height = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const allRows: FlattenedSkillRow[] = [];
  skills.forEach((group, cIdx) => {
    group.skills.forEach((sk) => {
      allRows.push({
        categoryIndex: cIdx + 1,
        categoryLabel: group.label,
        skillName: sk.name,
        matchingSlugs: findMatchingProjects(sk.name),
      });
    });
  });

  let activeTab = 0; // 0 = ALL, 1..5 = specific category
  let selectedVisibleIdx = 0;
  let hitRegions: HitRegion[] = [];

  function getVisibleRows(): FlattenedSkillRow[] {
    if (activeTab === 0) return allRows;
    return allRows.filter((r) => r.categoryIndex === activeTab);
  }

  function redraw(): void {
    hitRegions = [];

    // Cream technical squad sheet paper
    ctx.fillStyle = "#f2ebdc";
    ctx.fillRect(0, 0, width, height);

    // Subtle pitch-watermark lines
    ctx.strokeStyle = "rgba(38, 62, 48, 0.08)";
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, width - 48, height - 48);
    ctx.beginPath();
    ctx.arc(width / 2, height / 2 + 20, 120, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(24, height / 2 + 20);
    ctx.lineTo(width - 24, height / 2 + 20);
    ctx.stroke();

    // Header
    ctx.fillStyle = "#1d2722";
    ctx.fillRect(40, 44, width - 80, 74);

    ctx.fillStyle = "#e0a96d";
    ctx.font = "700 13px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText("TECHNICAL MATCHDAY SQUAD SHEET · MERVIN YU", 60, 72);

    ctx.fillStyle = "#f2ebdc";
    ctx.font = "700 22px Georgia, serif";
    ctx.fillText("Core Stack & Production Roster (22)", 60, 102);

    // 6 Filter Tabs: ALL + 5 Categories
    const tabLabels = [
      "1 ALL",
      "2 LANG",
      "3 DATA/ML",
      "4 WEB",
      "5 DB",
      "6 TOOLS",
    ];
    let tx = 40;
    const tabW = (width - 80 - 5 * 8) / 6;
    tabLabels.forEach((lbl, idx) => {
      const isActive = activeTab === idx;
      ctx.fillStyle = isActive ? "#b85032" : "#e3dac6";
      ctx.strokeStyle = isActive ? "#b85032" : "#c5baa4";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(tx, 134, tabW, 40, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isActive ? "#f8f4ec" : "#2b2a27";
      ctx.font = "700 13px ui-monospace, SFMono-Regular, Menlo, monospace";
      const lw = ctx.measureText(lbl).width;
      ctx.fillText(lbl, tx + (tabW - lw) / 2, 159);

      hitRegions.push({
        x: tx,
        y: 134,
        w: tabW,
        h: 40,
        onClick: () => {
          activeTab = idx;
          selectedVisibleIdx = 0;
          redraw();
        },
      });
      tx += tabW + 8;
    });

    // Rows
    const visible = getVisibleRows();
    if (selectedVisibleIdx >= visible.length) selectedVisibleIdx = 0;

    const listTop = 192;
    const maxListH = height - 350;
    const rowH = Math.min(48, Math.floor(maxListH / Math.max(visible.length, 1)));
    const compact = visible.length > 14;

    if (compact) {
      // 2-column clean squad sheet layout when ALL (22 skills) is active
      const colW = (width - 96) / 2;
      visible.forEach((row, idx) => {
        const col = idx < 11 ? 0 : 1;
        const rInCol = idx < 11 ? idx : idx - 11;
        const rx = 40 + col * (colW + 16);
        const ry = listTop + rInCol * 54;
        const selected = idx === selectedVisibleIdx;

        ctx.fillStyle = selected ? "#1d2722" : "rgba(255, 255, 255, 0.45)";
        ctx.strokeStyle = selected ? "#b85032" : "rgba(29, 39, 34, 0.14)";
        ctx.lineWidth = selected ? 2 : 1;
        ctx.beginPath();
        ctx.roundRect(rx, ry, colW, 46, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = selected ? "#e0a96d" : "#7c7263";
        ctx.font = "700 12px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText(String(idx + 1).padStart(2, "0"), rx + 12, ry + 28);

        ctx.fillStyle = selected ? "#f2ebdc" : "#1c1a17";
        ctx.font = "700 16px system-ui, -apple-system, sans-serif";
        ctx.fillText(row.skillName, rx + 40, ry + 28);

        ctx.fillStyle = selected ? "#b6afa1" : "#6c655a";
        ctx.font = "600 11px ui-monospace, SFMono-Regular, Menlo, monospace";
        const catShort = row.categoryLabel.split(" ")[0].toUpperCase();
        const cw = ctx.measureText(catShort).width;
        ctx.fillText(catShort, rx + colW - 12 - cw, ry + 28);

        hitRegions.push({
          x: rx,
          y: ry,
          w: colW,
          h: 46,
          onClick: () => {
            selectedVisibleIdx = idx;
            redraw();
          },
        });
      });
    } else {
      // Single-column detailed category view
      visible.forEach((row, idx) => {
        const ry = listTop + idx * (Math.max(rowH, 54) + 6);
        const selected = idx === selectedVisibleIdx;

        ctx.fillStyle = selected ? "#1d2722" : "rgba(255, 255, 255, 0.55)";
        ctx.strokeStyle = selected ? "#b85032" : "rgba(29, 39, 34, 0.16)";
        ctx.lineWidth = selected ? 2 : 1;
        ctx.beginPath();
        ctx.roundRect(40, ry, width - 80, 52, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = selected ? "#e0a96d" : "#7c7263";
        ctx.font = "700 14px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText(`#${String(idx + 1).padStart(2, "0")}`, 58, ry + 31);

        ctx.fillStyle = selected ? "#f2ebdc" : "#1c1a17";
        ctx.font = "700 20px system-ui, -apple-system, sans-serif";
        ctx.fillText(row.skillName, 108, ry + 32);

        ctx.fillStyle = selected ? "#76d1a5" : "#4b554e";
        ctx.font = "600 13px ui-monospace, SFMono-Regular, Menlo, monospace";
        const projPreview = row.matchingSlugs[0]?.name ?? "";
        const pw = ctx.measureText(projPreview).width;
        ctx.fillText(projPreview, width - 58 - pw, ry + 31);

        hitRegions.push({
          x: 40,
          y: ry,
          w: width - 80,
          h: 52,
          onClick: () => {
            selectedVisibleIdx = idx;
            redraw();
          },
        });
      });
    }

    // Footer Stamp: Linked Project Jump
    const activeSkill = visible[selectedVisibleIdx];
    const footerY = height - 154;
    ctx.fillStyle = "#e6decb";
    ctx.strokeStyle = "#b85032";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(40, footerY, width - 80, 110, 10);
    ctx.fill();
    ctx.stroke();

    if (activeSkill) {
      ctx.fillStyle = "#b85032";
      ctx.font = "700 13px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(
        `DEPLOYED IN PRODUCTION · ${activeSkill.skillName.toUpperCase()} (${activeSkill.categoryLabel.toUpperCase()})`,
        60,
        footerY + 32,
      );

      let px = 60;
      activeSkill.matchingSlugs.forEach((m, mIdx) => {
        const label = `${mIdx === 0 ? "↵ " : ""}${m.name}`;
        ctx.font = "700 14px ui-monospace, SFMono-Regular, Menlo, monospace";
        const bw = Math.min(320, ctx.measureText(label).width + 26);
        if (px + bw > width - 56) return;

        ctx.fillStyle = mIdx === 0 ? "#1d2722" : "#d5cbb5";
        ctx.beginPath();
        ctx.roundRect(px, footerY + 50, bw, 40, 8);
        ctx.fill();

        ctx.fillStyle = mIdx === 0 ? "#f2ebdc" : "#1c1a17";
        ctx.fillText(label, px + 13, footerY + 75);

        hitRegions.push({
          x: px,
          y: footerY + 50,
          w: bw,
          h: 40,
          onClick: () => onJumpToProject(m.slug),
        });
        px += bw + 10;
      });
    }

    texture.needsUpdate = true;
  }

  redraw();

  return {
    texture,
    getCategoryFilter: () => activeTab,
    setCategoryFilter: (tabIdx: number) => {
      activeTab = THREE.MathUtils.clamp(tabIdx, 0, skills.length);
      selectedVisibleIdx = 0;
      redraw();
    },
    cycleCategory: (dir: -1 | 1) => {
      activeTab = (activeTab + dir + (skills.length + 1)) % (skills.length + 1);
      selectedVisibleIdx = 0;
      redraw();
    },
    moveSkillSelection: (dir: -1 | 1) => {
      const visible = getVisibleRows();
      if (visible.length === 0) return;
      selectedVisibleIdx =
        (selectedVisibleIdx + dir + visible.length) % visible.length;
      redraw();
    },
    jumpToSelectedProject: () => {
      const visible = getVisibleRows();
      const row = visible[selectedVisibleIdx];
      if (row && row.matchingSlugs[0]) {
        onJumpToProject(row.matchingSlugs[0].slug);
      }
    },
    handleUvClick: (u: number, v: number) => {
      const px = u * width;
      const py = v * height;
      for (const r of hitRegions) {
        if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
          r.onClick();
          return true;
        }
      }
      return false;
    },
    dispose: () => {
      texture.dispose();
    },
  };
}
