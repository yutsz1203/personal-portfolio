"use client";

import {
  ArrowLeft,
  BookOpen,
  Briefcase,
  Compass,
  Monitor,
  Shirt,
} from "lucide-react";

import type { StudyMode, ZoneId } from "@/lib/study/types";
import { cn } from "@/lib/utils";
import { ModeToggle } from "./ModeToggle";

interface StudyHudProps {
  mode: StudyMode;
  activeZone: ZoneId;
  hoveredLabel: string | null;
  onSelectZone: (zone: ZoneId) => void;
  onChangeMode: (nextMode: StudyMode) => void;
  lampOn: boolean;
  onToggleLamp: () => void;
}

const DOCK_ITEMS: readonly {
  zone: ZoneId;
  label: string;
  shortLabel: string;
  icon: typeof Compass;
}[] = [
  { zone: "overview", label: "Study", shortLabel: "Study", icon: Compass },
  {
    zone: "workstation",
    label: "Workstation",
    shortLabel: "Desk",
    icon: Monitor,
  },
  { zone: "career", label: "Tactical", shortLabel: "Career", icon: Briefcase },
  { zone: "bookshelf", label: "Books", shortLabel: "Books", icon: BookOpen },
  { zone: "jerseys", label: "Jerseys", shortLabel: "About", icon: Shirt },
];

export function StudyHud({
  mode,
  activeZone,
  hoveredLabel,
  onSelectZone,
  onChangeMode,
  lampOn,
  onToggleLamp,
}: StudyHudProps) {
  const isZoomed = activeZone !== "overview";

  return (
    <>
      {/* Top Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 px-3 py-3 sm:px-5 sm:py-4">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectZone("overview")}
            className={cn(
              "study-hifi-glass min-h-[44px] items-center gap-2 rounded-full px-3.5 text-xs font-semibold tracking-[0.14em] whitespace-nowrap text-[#f0eee6] uppercase transition-colors hover:border-[#f0eee6]/30 sm:px-4",
              isZoomed ? "hidden sm:inline-flex" : "inline-flex",
            )}
          >
            <span>Mervin Yu</span>
            <span className="hidden text-[10px] font-normal tracking-wider text-[#b6afa1] sm:inline">
              · Study
            </span>
          </button>

          {isZoomed && (
            <button
              type="button"
              onClick={() => onSelectZone("overview")}
              className="study-hifi-glass inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium whitespace-nowrap text-[#f0eee6] transition-colors hover:border-[#d97757]/60 hover:text-[#e0a96d]"
            >
              <ArrowLeft className="size-3.5 shrink-0" aria-hidden />
              <span>Back to Study</span>
              <kbd className="ml-1 hidden rounded bg-[#f0eee6]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#b6afa1] sm:inline">
                Esc
              </kbd>
            </button>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleLamp}
            aria-pressed={lampOn}
            title="Toggle banker's lamp"
            className={cn(
              "study-hifi-glass hidden min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors sm:inline-flex",
              lampOn
                ? "border-[#2f6f52]/70 text-[#f0eee6]"
                : "text-[#8b8477] hover:text-[#f0eee6]",
            )}
          >
            <span
              className={cn(
                "size-2 rounded-full transition-colors",
                lampOn ? "bg-[#3f946d] shadow-[0_0_8px_#3f946d]" : "bg-[#5a554c]",
              )}
              aria-hidden
            />
            <span>Lamp</span>
          </button>

          <ModeToggle mode={mode} onChange={onChangeMode} variant="hifi" />
        </div>
      </header>

      {/* Hover Pill Tooltip (Desktop) */}
      {hoveredLabel && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-22 left-1/2 z-30 hidden -translate-x-1/2 rounded-full border border-[#f0eee6]/20 bg-[#161412]/90 px-3.5 py-1.5 font-mono text-[11px] tracking-wider text-[#f0eee6] uppercase shadow-lg backdrop-blur-md md:block"
        >
          {hoveredLabel}
        </div>
      )}

      {/* Bottom Quick-Jump Dock (hidden on mobile while a bottom-sheet drawer is open so it doesn't collide) */}
      <nav
        aria-label="Study zones"
        className={cn(
          "pointer-events-none fixed inset-x-0 bottom-3 z-30 flex flex-col items-center gap-1.5 px-2 sm:bottom-4",
          isZoomed && "hidden md:flex",
        )}
      >
        {!isZoomed && (
          <p className="hidden font-mono text-[11px] tracking-wide text-[#b6afa1]/85 drop-shadow md:block">
            Drag to look around · Scroll to zoom · Click any object · Esc to reset
          </p>
        )}

        <div className="study-hifi-glass pointer-events-auto flex w-full max-w-[374px] items-center justify-between gap-0.5 rounded-full p-1 shadow-xl sm:w-auto sm:max-w-none sm:gap-1">
          {DOCK_ITEMS.map(({ zone, label, shortLabel, icon: Icon }) => {
            const active = activeZone === zone;
            return (
              <button
                key={zone}
                type="button"
                onClick={() => onSelectZone(zone)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-full px-2 text-[11px] font-medium whitespace-nowrap transition-colors sm:flex-initial sm:gap-1.5 sm:px-4 sm:text-xs",
                  active
                    ? "bg-[#d97757] text-[#161412]"
                    : "text-[#f0eee6]/85 hover:bg-[#f0eee6]/10 hover:text-[#f0eee6]",
                )}
              >
                <Icon className="size-3.5 shrink-0" aria-hidden />
                <span className="sm:hidden">{shortLabel}</span>
                <span className="hidden sm:inline">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
