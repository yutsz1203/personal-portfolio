"use client";

import { BookOpen, Monitor } from "lucide-react";

import type { StudyMode } from "@/lib/study/types";
import { cn } from "@/lib/utils";

interface ModeToggleProps {
  mode: StudyMode;
  onChange: (nextMode: StudyMode) => void;
  variant?: "hifi" | "lofi";
  webgl2Available?: boolean;
  className?: string;
}

export function ModeToggle({
  mode,
  onChange,
  variant = "hifi",
  webgl2Available = true,
  className,
}: ModeToggleProps) {
  if (variant === "lofi") {
    return (
      <button
        type="button"
        onClick={() => onChange("hifi")}
        disabled={!webgl2Available}
        title={
          webgl2Available
            ? "Switch to interactive 3D Study (Hi-Fi)"
            : "WebGL2 is required for 3D Study mode"
        }
        className={cn(
          "inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-3 py-1.5 text-xs font-medium tracking-wide text-foreground transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
      >
        <Monitor className="size-3.5 text-accent-clay" aria-hidden />
        <span>Hi-Fi Study</span>
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="View mode"
      className={cn(
        "study-hifi-glass inline-flex items-center rounded-full p-0.5 text-xs",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => onChange("hifi")}
        aria-pressed={mode === "hifi"}
        className={cn(
          "inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 font-medium whitespace-nowrap transition-colors sm:gap-1.5 sm:px-3",
          mode === "hifi"
            ? "bg-[#d97757] text-[#161412]"
            : "text-[#b6afa1] hover:text-[#f0eee6]",
        )}
      >
        <Monitor className="size-3.5 shrink-0" aria-hidden />
        <span>Hi-Fi</span>
      </button>
      <button
        type="button"
        onClick={() => onChange("lofi")}
        aria-pressed={mode === "lofi"}
        className={cn(
          "inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 font-medium whitespace-nowrap transition-colors sm:gap-1.5 sm:px-3",
          mode === "lofi"
            ? "bg-[#d97757] text-[#161412]"
            : "text-[#b6afa1] hover:text-[#f0eee6]",
        )}
      >
        <BookOpen className="size-3.5 shrink-0" aria-hidden />
        <span>Lo-Fi</span>
      </button>
    </div>
  );
}
