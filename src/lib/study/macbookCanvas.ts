import * as THREE from "three";

import { education } from "@/content/education";
import { experience } from "@/content/experience";
import { profile } from "@/content/profile";
import type { ZoneId } from "./types";

export type MacBookTab = "profile" | "career" | "online";

export interface MacBookCommandActions {
  onNavigateZone: (zone: ZoneId) => void;
  onToggleLamp: () => void;
  onToggleRadio: () => void;
  onCycleStation: () => void;
}

interface HitRegion {
  x: number;
  y: number;
  w: number;
  h: number;
  onClick: () => void;
}

interface OnlineLinkItem {
  label: string;
  sublabel: string;
  actionLabel: string;
  url?: string;
  copyText?: string;
}

const ONLINE_LINKS: readonly OnlineLinkItem[] = [
  {
    label: "GitHub",
    sublabel: "github.com/yutsz1203",
    actionLabel: "OPEN ↗",
    url: profile.githubUrl,
  },
  {
    label: "LinkedIn",
    sublabel: "linkedin.com/in/mervin-yu",
    actionLabel: "OPEN ↗",
    url: profile.linkedinUrl,
  },
  {
    label: "Email",
    sublabel: profile.email,
    actionLabel: "COPY",
    copyText: profile.email,
  },
  {
    label: "LeetCode",
    sublabel: "leetcode.com/u/yutsz",
    actionLabel: "OPEN ↗",
    url: profile.leetcodeUrl,
  },
];

const STRENGTH_TAGS = [
  "Bivariate Poisson & Dixon-Coles",
  "Odds Devigging & Kelly Sizing",
  "Airflow · dbt · PostgreSQL ELT",
  "Python · TypeScript · Next.js",
  "Risk Management & Backtesting",
] as const;

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export interface MacBookScoutingController {
  texture: THREE.CanvasTexture;
  getTab: () => MacBookTab;
  setTab: (tab: MacBookTab) => void;
  scrollBy: (deltaY: number) => void;
  moveSelection: (dir: -1 | 1) => void;
  activateSelection: () => void;
  handleUvClick: (u: number, v: number) => boolean;
  handleKeyInput: (key: string) => boolean;
  getCliValue: () => string;
  getCliStatus: () => string;
  dispose: () => void;
}

export function createMacBookScoutingController(
  actions: MacBookCommandActions,
): MacBookScoutingController {
  const width = 1024;
  const height = 648;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  let activeTab: MacBookTab = "profile";
  let scrollOffset = 0;
  let maxScroll = 0;
  let selectedLinkIdx = 0;
  let copiedFeedbackUntil = 0;
  let cliInput = "";
  let cliStatus = "Type `help` or click any tab";
  let hitRegions: HitRegion[] = [];

  const profileSummaryText = profile.summary.map((s) => s.text).join("");

  function copyEmail(email: string): void {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(email).catch(() => {});
    }
    copiedFeedbackUntil = performance.now() + 2400;
    cliStatus = `Copied ${email}`;
    redraw();
  }

  function triggerLink(idx: number): void {
    const item = ONLINE_LINKS[idx];
    if (!item) return;
    if (item.copyText) {
      copyEmail(item.copyText);
    } else if (item.url && typeof window !== "undefined") {
      window.open(item.url, "_blank", "noopener,noreferrer");
      cliStatus = `Opened ${item.label}`;
      redraw();
    }
  }

  function executeCommand(raw: string): void {
    const cmd = raw.trim().toLowerCase();
    cliInput = "";
    if (!cmd) {
      redraw();
      return;
    }
    switch (cmd) {
      case "help":
        cliStatus =
          "cmds: profile, career, online, projects, skills, books, collections, bestxi, lamp, radio, sound, clear";
        break;
      case "profile":
        activeTab = "profile";
        scrollOffset = 0;
        cliStatus = "Switched to PROFILE";
        break;
      case "career":
        activeTab = "career";
        scrollOffset = 0;
        cliStatus = "Switched to CAREER & EDU";
        break;
      case "online":
        activeTab = "online";
        scrollOffset = 0;
        cliStatus = "Switched to ONLINE";
        break;
      case "projects":
        cliStatus = "Panning to PROJECTS...";
        actions.onNavigateZone("projects");
        break;
      case "skills":
        cliStatus = "Panning to SKILLS...";
        actions.onNavigateZone("skills");
        break;
      case "books":
        cliStatus = "Panning to BOOKS...";
        actions.onNavigateZone("books");
        break;
      case "collections":
        cliStatus = "Panning to COLLECTIONS...";
        actions.onNavigateZone("collections-jerseys");
        break;
      case "bestxi":
        cliStatus = "Panning to MY BEST XI...";
        actions.onNavigateZone("collections-bestxi");
        break;
      case "lamp":
        actions.onToggleLamp();
        cliStatus = "Toggled Banker's Lamp";
        break;
      case "radio":
        actions.onCycleStation();
        cliStatus = "Cycled Commentary Radio station";
        break;
      case "sound":
        actions.onToggleRadio();
        cliStatus = "Toggled Commentary Radio power";
        break;
      case "clear":
        cliStatus = "Ready";
        break;
      default:
        cliStatus = `Unknown cmd '${cmd}' — type help`;
        break;
    }
    redraw();
  }

  function redraw(): void {
    hitRegions = [];

    // Background — dark obsidian scouting terminal
    ctx.fillStyle = "#0e1217";
    ctx.fillRect(0, 0, width, height);

    // Subtle pitch grid lines
    ctx.strokeStyle = "rgba(224, 169, 109, 0.045)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= width; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Header bar
    ctx.fillStyle = "#151b22";
    ctx.fillRect(0, 0, width, 66);
    ctx.fillStyle = "rgba(240, 238, 230, 0.10)";
    ctx.fillRect(0, 65, width, 1);

    // Status dot + dossier label
    ctx.fillStyle = "#3f946d";
    ctx.beginPath();
    ctx.arc(34, 33, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f0eee6";
    ctx.font = "600 18px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText("SCOUTING DOSSIER // MERVIN YU", 52, 39);

    // 3 Top Tabs
    const tabs: { id: MacBookTab; label: string; w: number }[] = [
      { id: "profile", label: "1 PROFILE", w: 132 },
      { id: "career", label: "2 CAREER & EDU", w: 176 },
      { id: "online", label: "3 ONLINE", w: 126 },
    ];
    let tx = width - 28 - tabs.reduce((acc, t) => acc + t.w + 10, -10);
    for (const tab of tabs) {
      const isActive = activeTab === tab.id;
      ctx.fillStyle = isActive ? "#d97757" : "rgba(240, 238, 230, 0.08)";
      ctx.beginPath();
      ctx.roundRect(tx, 16, tab.w, 34, 8);
      ctx.fill();

      ctx.fillStyle = isActive ? "#12100e" : "#c7c1b4";
      ctx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
      const tw = ctx.measureText(tab.label).width;
      ctx.fillText(tab.label, tx + (tab.w - tw) / 2, 38);

      hitRegions.push({
        x: tx,
        y: 16,
        w: tab.w,
        h: 34,
        onClick: () => {
          activeTab = tab.id;
          scrollOffset = 0;
          cliStatus = `Viewing ${tab.label.slice(2)}`;
          redraw();
        },
      });
      tx += tab.w + 10;
    }

    // Content Viewport Clip Region
    const bodyTop = 82;
    const bodyBottom = height - 66;
    const bodyHeight = bodyBottom - bodyTop;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, bodyTop, width, bodyHeight);
    ctx.clip();

    if (activeTab === "profile") {
      // Identity card
      let cy = bodyTop + 16 - scrollOffset;

      ctx.fillStyle = "#171e27";
      ctx.strokeStyle = "rgba(240, 238, 230, 0.12)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(36, cy, width - 72, 134, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#e0a96d";
      ctx.font = "600 13px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText("ANALYST PROFILE · HONG KONG", 60, cy + 32);

      ctx.fillStyle = "#f0eee6";
      ctx.font = "700 32px Georgia, serif";
      ctx.fillText(profile.name, 60, cy + 72);

      ctx.fillStyle = "#b6afa1";
      ctx.font = "500 17px system-ui, -apple-system, sans-serif";
      ctx.fillText(
        `${profile.title} · CUHK First Class Honours · Risk Management Science`,
        60,
        cy + 104,
      );

      // Availability badge
      ctx.fillStyle = "rgba(63, 148, 109, 0.18)";
      ctx.strokeStyle = "rgba(63, 148, 109, 0.55)";
      ctx.beginPath();
      ctx.roundRect(width - 278, cy + 24, 214, 32, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#76d1a5";
      ctx.font = "600 13px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText("● OPEN TO ROLES · HK / UK", width - 262, cy + 45);

      cy += 164;

      // Scouting Bio Prose
      ctx.fillStyle = "#e0a96d";
      ctx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText("SCOUTING SUMMARY", 38, cy);
      cy += 32;

      ctx.fillStyle = "#e6e1d5";
      ctx.font = "400 21px Georgia, serif";
      const bioLines = wrapText(ctx, profileSummaryText, width - 84);
      for (const line of bioLines) {
        ctx.fillText(line, 38, cy);
        cy += 32;
      }

      cy += 18;
      ctx.fillStyle = "#e0a96d";
      ctx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText("CORE ANALYTICAL STRENGTHS", 38, cy);
      cy += 22;

      let tagX = 38;
      let tagY = cy;
      ctx.font = "500 15px ui-monospace, SFMono-Regular, Menlo, monospace";
      for (const tag of STRENGTH_TAGS) {
        const tagW = ctx.measureText(tag).width + 28;
        if (tagX + tagW > width - 38) {
          tagX = 38;
          tagY += 44;
        }
        ctx.fillStyle = "rgba(217, 119, 87, 0.14)";
        ctx.strokeStyle = "rgba(217, 119, 87, 0.42)";
        ctx.beginPath();
        ctx.roundRect(tagX, tagY, tagW, 34, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#f0eee6";
        ctx.fillText(tag, tagX + 14, tagY + 22);
        tagX += tagW + 12;
      }
      cy = tagY + 56;
      maxScroll = Math.max(0, cy + scrollOffset - bodyBottom + 16);
    } else if (activeTab === "career") {
      let cy = bodyTop + 18 - scrollOffset;

      ctx.fillStyle = "#e0a96d";
      ctx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText("EXPERIENCE LEDGER", 38, cy + 12);
      cy += 30;

      for (const exp of experience) {
        ctx.fillStyle = "#171e27";
        ctx.strokeStyle = "rgba(240, 238, 230, 0.10)";
        ctx.beginPath();
        ctx.roundRect(36, cy, width - 72, 92, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#f0eee6";
        ctx.font = "600 19px system-ui, -apple-system, sans-serif";
        ctx.fillText(`${exp.role} — ${exp.company}`, 56, cy + 32);

        ctx.fillStyle = "#d97757";
        ctx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
        const dateStr = `${exp.dates.start} → ${exp.dates.end ?? "Present"}`;
        const dw = ctx.measureText(dateStr).width;
        ctx.fillText(dateStr, width - 58 - dw, cy + 31);

        ctx.fillStyle = "#b6afa1";
        ctx.font = "400 15px system-ui, -apple-system, sans-serif";
        ctx.fillText(exp.highlights[0] ?? "", 56, cy + 58);

        ctx.fillStyle = "#8a96a3";
        ctx.font = "500 13px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText((exp.tech ?? []).join(" · "), 56, cy + 79);

        cy += 106;
      }

      cy += 12;
      ctx.fillStyle = "#e0a96d";
      ctx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText("EDUCATION & EXCHANGE", 38, cy + 12);
      cy += 30;

      for (const edu of education) {
        ctx.fillStyle = "#141920";
        ctx.strokeStyle = "rgba(240, 238, 230, 0.08)";
        ctx.beginPath();
        ctx.roundRect(36, cy, width - 72, 74, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#f0eee6";
        ctx.font = "600 18px system-ui, -apple-system, sans-serif";
        ctx.fillText(edu.institution, 56, cy + 30);

        ctx.fillStyle = "#76d1a5";
        ctx.font = "600 13px ui-monospace, SFMono-Regular, Menlo, monospace";
        const dStr = `${edu.dates.start} → ${edu.dates.end ?? "Present"}`;
        ctx.fillText(dStr, width - 58 - ctx.measureText(dStr).width, cy + 30);

        ctx.fillStyle = "#b6afa1";
        ctx.font = "400 15px system-ui, -apple-system, sans-serif";
        const sub = [edu.degree, edu.classification, ...(edu.highlights ?? [])]
          .filter(Boolean)
          .join(" · ");
        ctx.fillText(sub, 56, cy + 55);

        cy += 86;
      }

      maxScroll = Math.max(0, cy + scrollOffset - bodyBottom + 16);
    } else {
      // ONLINE tab
      maxScroll = 0;
      let cy = bodyTop + 26;
      ctx.fillStyle = "#e0a96d";
      ctx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(
        "DIRECT CHANNELS · CLICK OR ↑↓ + ENTER TO OPEN / COPY",
        38,
        cy,
      );
      cy += 26;

      const isCopied = performance.now() < copiedFeedbackUntil;
      ONLINE_LINKS.forEach((item, idx) => {
        const selected = idx === selectedLinkIdx;
        const rowY = cy + idx * 96;
        ctx.fillStyle = selected ? "rgba(217, 119, 87, 0.16)" : "#171e27";
        ctx.strokeStyle = selected
          ? "#d97757"
          : "rgba(240, 238, 230, 0.11)";
        ctx.lineWidth = selected ? 2 : 1.2;
        ctx.beginPath();
        ctx.roundRect(38, rowY, width - 76, 80, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#f0eee6";
        ctx.font = "600 22px system-ui, -apple-system, sans-serif";
        ctx.fillText(item.label, 62, rowY + 35);

        ctx.fillStyle = "#a8b2be";
        ctx.font = "500 15px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText(item.sublabel, 62, rowY + 61);

        const badge =
          item.copyText && isCopied ? "COPIED ✓" : item.actionLabel;
        ctx.fillStyle =
          item.copyText && isCopied
            ? "#3f946d"
            : selected
              ? "#d97757"
              : "rgba(240, 238, 230, 0.12)";
        ctx.beginPath();
        ctx.roundRect(width - 178, rowY + 22, 114, 36, 8);
        ctx.fill();

        ctx.fillStyle =
          selected || (item.copyText && isCopied) ? "#12100e" : "#f0eee6";
        ctx.font = "700 14px ui-monospace, SFMono-Regular, Menlo, monospace";
        const bw = ctx.measureText(badge).width;
        ctx.fillText(badge, width - 178 + (114 - bw) / 2, rowY + 45);

        hitRegions.push({
          x: 38,
          y: rowY,
          w: width - 76,
          h: 80,
          onClick: () => {
            selectedLinkIdx = idx;
            triggerLink(idx);
          },
        });
      });
    }
    ctx.restore();

    // Scroll indicator if scrollable
    if (maxScroll > 0) {
      const ratio = scrollOffset / maxScroll;
      const trackH = bodyHeight - 24;
      const thumbH = Math.max(42, trackH * 0.35);
      const thumbY = bodyTop + 12 + ratio * (trackH - thumbH);
      ctx.fillStyle = "rgba(240, 238, 230, 0.12)";
      ctx.fillRect(width - 14, bodyTop + 12, 4, trackH);
      ctx.fillStyle = "#d97757";
      ctx.fillRect(width - 14, thumbY, 4, thumbH);
    }

    // Bottom Interactive CLI Prompt Bar
    ctx.fillStyle = "#090c10";
    ctx.fillRect(0, height - 60, width, 60);
    ctx.fillStyle = "rgba(240, 238, 230, 0.12)";
    ctx.fillRect(0, height - 60, width, 1);

    ctx.fillStyle = "#d97757";
    ctx.font = "700 17px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(">", 28, height - 24);

    ctx.fillStyle = "#f0eee6";
    const promptDisplay = cliInput ? `${cliInput}▌` : "▌";
    ctx.fillText(promptDisplay, 50, height - 24);

    ctx.fillStyle = "#8a96a3";
    ctx.font = "500 14px ui-monospace, SFMono-Regular, Menlo, monospace";
    const statusText = cliStatus.slice(0, 56);
    const sw = ctx.measureText(statusText).width;
    ctx.fillText(statusText, width - 28 - sw, height - 24);

    texture.needsUpdate = true;
  }

  redraw();

  return {
    texture,
    getTab: () => activeTab,
    setTab: (tab: MacBookTab) => {
      activeTab = tab;
      scrollOffset = 0;
      redraw();
    },
    scrollBy: (deltaY: number) => {
      if (maxScroll <= 0) return;
      scrollOffset = THREE.MathUtils.clamp(scrollOffset + deltaY, 0, maxScroll);
      redraw();
    },
    moveSelection: (dir: -1 | 1) => {
      if (activeTab === "online") {
        selectedLinkIdx =
          (selectedLinkIdx + dir + ONLINE_LINKS.length) % ONLINE_LINKS.length;
        redraw();
      } else {
        scrollOffset = THREE.MathUtils.clamp(
          scrollOffset + dir * 72,
          0,
          maxScroll,
        );
        redraw();
      }
    },
    activateSelection: () => {
      if (activeTab === "online") {
        triggerLink(selectedLinkIdx);
      }
    },
    handleUvClick: (u: number, v: number) => {
      const px = u * width;
      const py = v * height;
      for (const region of hitRegions) {
        if (
          px >= region.x &&
          px <= region.x + region.w &&
          py >= region.y &&
          py <= region.y + region.h
        ) {
          region.onClick();
          return true;
        }
      }
      return false;
    },
    handleKeyInput: (key: string) => {
      if (key === "Tab") {
        const order: MacBookTab[] = ["profile", "career", "online"];
        const next = order[(order.indexOf(activeTab) + 1) % order.length];
        activeTab = next;
        scrollOffset = 0;
        redraw();
        return true;
      }
      if (!cliInput && (key === "1" || key === "2" || key === "3")) {
        const map: Record<string, MacBookTab> = {
          "1": "profile",
          "2": "career",
          "3": "online",
        };
        activeTab = map[key];
        scrollOffset = 0;
        redraw();
        return true;
      }
      if (!cliInput && (key === "l" || key === "L")) {
        activeTab = "online";
        scrollOffset = 0;
        cliStatus = "Jumped to ONLINE links";
        redraw();
        return true;
      }
      if (key === "ArrowUp") {
        if (activeTab === "online") {
          selectedLinkIdx =
            (selectedLinkIdx - 1 + ONLINE_LINKS.length) % ONLINE_LINKS.length;
        } else {
          scrollOffset = Math.max(0, scrollOffset - 72);
        }
        redraw();
        return true;
      }
      if (key === "ArrowDown") {
        if (activeTab === "online") {
          selectedLinkIdx = (selectedLinkIdx + 1) % ONLINE_LINKS.length;
        } else {
          scrollOffset = Math.min(maxScroll, scrollOffset + 72);
        }
        redraw();
        return true;
      }
      if (key === "Enter") {
        if (cliInput.trim()) {
          executeCommand(cliInput);
          return true;
        }
        if (activeTab === "online") {
          triggerLink(selectedLinkIdx);
          return true;
        }
        return false;
      }
      if (key === "Backspace") {
        if (cliInput.length > 0) {
          cliInput = cliInput.slice(0, -1);
          redraw();
          return true;
        }
        return false;
      }
      if (key.length === 1 && /^[a-z0-9 ]$/i.test(key)) {
        if (cliInput.length < 24) {
          cliInput += key;
          redraw();
        }
        return true;
      }
      return false;
    },
    getCliValue: () => cliInput,
    getCliStatus: () => cliStatus,
    dispose: () => {
      texture.dispose();
    },
  };
}
