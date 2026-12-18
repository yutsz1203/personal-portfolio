"use client";

import {
  ArrowLeft,
  BookOpen,
  Command,
  Lightbulb,
  Volume2,
  VolumeX,
} from "lucide-react";

import type { StudyMode, ZoneId } from "@/lib/study/types";
import { cn } from "@/lib/utils";

interface StudyHudProps {
  activeZone: ZoneId;
  hoveredLabel: string | null;
  onSelectZone: (zone: ZoneId) => void;
  onChangeMode: (nextMode: StudyMode) => void;
  lampOn: boolean;
  onToggleLamp: () => void;
  audioPlaying: boolean;
  audioStationLabel: string;
  onToggleAudio: () => void;
  onOpenCommandPalette: () => void;
}

const NAV_TABS: readonly {
  id: "about" | "projects" | "skills" | "books" | "collections";
  label: string;
  targetZone: ZoneId;
}[] = [
  { id: "about", label: "ABOUT", targetZone: "about" },
  { id: "projects", label: "PROJECTS", targetZone: "projects" },
  { id: "skills", label: "SKILLS", targetZone: "skills" },
  { id: "books", label: "BOOKS", targetZone: "books" },
  { id: "collections", label: "COLLECTIONS", targetZone: "collections-jerseys" },
];

const ZONE_HINTS: Record<ZoneId, string> = {
  overview: "Click any object · ⌘K search · 1–5 navigate",
  about: "Tab switch · ↑↓ scroll · L links · Type command · Esc back",
  projects: "↑↓ pick dossier · ←→ slides · Enter opens · 0 reset · Esc back",
  skills: "1–6 filter · ↑↓ skill · Enter jump to project · Esc back",
  books: "↑↓ / ←→ cycle books · Enter archive · Esc back",
  "collections-jerseys": "←→ cycle kits & scarves · Tab sub-view · Esc back",
  "collections-tickets": "←→ inspect ticket stub · Tab sub-view · Esc back",
  "collections-bestxi": "1–2 lineup · ←→ player · Tab sub-view · Esc back",
};

function isTabActive(
  tabId: (typeof NAV_TABS)[number]["id"],
  activeZone: ZoneId,
): boolean {
  if (tabId === "collections") {
    return (
      activeZone === "collections-jerseys" ||
      activeZone === "collections-tickets" ||
      activeZone === "collections-bestxi"
    );
  }
  return activeZone === tabId;
}

export function StudyHud({
  activeZone,
  hoveredLabel,
  onSelectZone,
  onChangeMode,
  lampOn,
  onToggleLamp,
  audioPlaying,
  audioStationLabel,
  onToggleAudio,
  onOpenCommandPalette,
}: StudyHudProps) {
  const isZoomed = activeZone !== "overview";
  const hint = ZONE_HINTS[activeZone];

  return (
    <>
      {/* Desktop HUD (>= 768px) */}
      <div className="hidden md:block">
        <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-6 bg-gradient-to-b from-[#161412]/55 via-[#161412]/20 to-transparent px-8 py-5">
          <button
            type="button"
            onClick={() => onSelectZone("overview")}
            className="pointer-events-auto cursor-pointer font-sans text-[15px] font-black tracking-[0.14em] text-[#f0eee6] uppercase drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)] transition-opacity hover:opacity-80"
          >
            MERVIN YU
          </button>

          <nav
            aria-label="Room sections"
            className="pointer-events-auto flex items-center gap-7"
          >
            {NAV_TABS.map((tab) => {
              const active = isTabActive(tab.id, activeZone);
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectZone(tab.targetZone)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "cursor-pointer py-1 font-mono text-[13px] font-medium tracking-[0.16em] whitespace-nowrap uppercase drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)] transition-colors",
                    active
                      ? "text-[#f0eee6] underline decoration-[#d97757] decoration-2 underline-offset-[6px]"
                      : "text-[#f0eee6]/70 hover:text-[#f0eee6]",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </header>

        {/* Hover Pill Tooltip */}
        {hoveredLabel && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed bottom-7 left-1/2 z-30 -translate-x-1/2 rounded-full border border-[#f0eee6]/20 bg-[#161412]/90 px-3.5 py-1.5 font-mono text-[11px] tracking-wider text-[#f0eee6] uppercase shadow-lg backdrop-blur-md"
          >
            {hoveredLabel}
          </div>
        )}

        {/* Bottom-Right Contextual Hotkey Hint + Utility Pills */}
        <div className="pointer-events-none fixed right-6 bottom-5 z-30 flex flex-col items-end gap-2">
          <p className="rounded-full bg-[#161412]/65 px-3 py-1 font-mono text-[11px] tracking-wide text-[#b6afa1] backdrop-blur-sm">
            {hint}
          </p>

          <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
            {isZoomed && (
              <button
                type="button"
                onClick={() => onSelectZone("overview")}
                className="study-hifi-glass inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3.5 font-mono text-[11px] font-semibold tracking-[0.1em] text-[#f0eee6] uppercase transition-colors hover:border-[#d97757]/70 hover:text-[#e0a96d]"
              >
                <ArrowLeft className="size-3 shrink-0" aria-hidden />
                <span>BACK TO HI-FI · ESC</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenCommandPalette}
              title="Open command palette (⌘K)"
              className="study-hifi-glass inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 font-mono text-[11px] font-semibold tracking-[0.1em] text-[#c7c1b4] uppercase transition-colors hover:border-[#f0eee6]/30 hover:text-[#f0eee6]"
            >
              <span>⌘K</span>
            </button>

            <button
              type="button"
              onClick={onToggleLamp}
              aria-pressed={lampOn}
              title="Toggle banker's lamp"
              className={cn(
                "study-hifi-glass inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 font-mono text-[11px] font-semibold tracking-[0.1em] uppercase transition-colors",
                lampOn
                  ? "border-[#2f6f52]/70 text-[#f0eee6]"
                  : "text-[#8b8477] hover:text-[#f0eee6]",
              )}
            >
              <span
                className={cn(
                  "size-2 rounded-full transition-colors",
                  lampOn
                    ? "bg-[#3f946d] shadow-[0_0_8px_#3f946d]"
                    : "bg-[#5a554c]",
                )}
                aria-hidden
              />
              <span>LAMP</span>
            </button>

            <button
              type="button"
              onClick={onToggleAudio}
              aria-pressed={audioPlaying}
              title="Toggle commentary radio"
              className={cn(
                "study-hifi-glass inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 font-mono text-[11px] font-semibold tracking-[0.1em] uppercase transition-colors",
                audioPlaying
                  ? "border-[#e0a96d]/70 text-[#f0eee6]"
                  : "text-[#8b8477] hover:text-[#f0eee6]",
              )}
            >
              {audioPlaying ? (
                <Volume2 className="size-3.5 text-[#e0a96d]" aria-hidden />
              ) : (
                <VolumeX className="size-3.5" aria-hidden />
              )}
              <span>{audioPlaying ? audioStationLabel : "SOUND"}</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeMode("lofi")}
              title="Switch to Lo-Fi reading view"
              className="study-hifi-glass inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 font-mono text-[11px] font-semibold tracking-[0.1em] text-[#c7c1b4] uppercase transition-colors hover:border-[#d97757]/60 hover:text-[#f0eee6]"
            >
              <BookOpen className="size-3 text-[#d97757]" aria-hidden />
              <span>LO-FI</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile HUD (< 768px) — Felix-Style Single-Row Top Header */}
      <div className="md:hidden">
        <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 bg-gradient-to-b from-[#161412]/70 via-[#161412]/30 to-transparent px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
          <nav
            aria-label="Room sections"
            className="pointer-events-auto flex min-w-0 flex-1 items-center justify-between gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {NAV_TABS.map((tab) => {
              const active = isTabActive(tab.id, activeZone);
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectZone(tab.targetZone)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "min-h-[30px] shrink-0 font-mono text-[10.5px] font-medium tracking-[0.08em] whitespace-nowrap uppercase drop-shadow-[0_1px_3px_rgba(0,0,0,0.75)] transition-colors",
                    active
                      ? "text-[#f0eee6] underline decoration-[#d97757] decoration-2 underline-offset-4"
                      : "text-[#f0eee6]/70 hover:text-[#f0eee6]",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 pl-1">
            <button
              type="button"
              onClick={onToggleAudio}
              aria-label={audioPlaying ? "Mute commentary radio" : "Play commentary radio"}
              aria-pressed={audioPlaying}
              className={cn(
                "inline-flex size-7 items-center justify-center rounded-full drop-shadow-[0_1px_3px_rgba(0,0,0,0.75)] transition-colors",
                audioPlaying
                  ? "text-[#e0a96d]"
                  : "text-[#f0eee6]/70 hover:text-[#f0eee6]",
              )}
            >
              {audioPlaying ? (
                <Volume2 className="size-3.5" aria-hidden />
              ) : (
                <VolumeX className="size-3.5" aria-hidden />
              )}
            </button>

            <button
              type="button"
              onClick={() => onChangeMode("lofi")}
              aria-label="Switch to Lo-Fi mode"
              className="inline-flex size-7 items-center justify-center rounded-full text-[#d97757] drop-shadow-[0_1px_3px_rgba(0,0,0,0.75)] transition-opacity hover:opacity-80"
            >
              <BookOpen className="size-3.5" aria-hidden />
            </button>
          </div>
        </header>

        {/* Bottom-Left Mobile Utility Controls (zero bottom nav dock) */}
        <div className="pointer-events-none fixed bottom-4 left-3 z-30 flex items-center gap-1.5">
          {isZoomed ? (
            <button
              type="button"
              onClick={() => onSelectZone("overview")}
              className="study-hifi-glass pointer-events-auto inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 font-mono text-[11px] font-semibold tracking-[0.08em] text-[#f0eee6] uppercase shadow-lg"
            >
              <span>← HI-FI</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onToggleLamp}
                aria-label="Toggle banker's lamp"
                aria-pressed={lampOn}
                className={cn(
                  "study-hifi-glass pointer-events-auto inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 font-mono text-[10px] font-semibold tracking-[0.08em] uppercase",
                  lampOn ? "border-[#2f6f52]/70 text-[#f0eee6]" : "text-[#8b8477]",
                )}
              >
                <Lightbulb className="size-3.5" aria-hidden />
                <span>LAMP</span>
              </button>
              <button
                type="button"
                onClick={onOpenCommandPalette}
                aria-label="Open command palette"
                className="study-hifi-glass pointer-events-auto inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 font-mono text-[10px] font-semibold tracking-[0.08em] text-[#c7c1b4] uppercase"
              >
                <Command className="size-3" aria-hidden />
                <span>K</span>
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
}
