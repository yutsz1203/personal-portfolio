"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";

interface StudyDrawerProps {
  open: boolean;
  title: string;
  subtitle?: string;
  headerExtra?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}

/**
 * Warm dark-study slide-over drawer (.study-hifi-ui).
 * - Desktop (md+): right-anchored 450px panel with 16-20px outer inset,
 *   leaving the left ~62% of the 3D scene completely unobstructed.
 * - Mobile (<md): bottom sheet capped at 52dvh so the top ~48% of the
 *   3D scene remains cleanly visible above the content.
 */
export function StudyDrawer({
  open,
  title,
  subtitle,
  headerExtra,
  onClose,
  children,
  className,
}: StudyDrawerProps) {
  if (!open) return null;

  return (
    <aside
      role="dialog"
      aria-modal="false"
      aria-label={title}
      className={cn(
        "study-hifi-glass-strong fixed z-40 flex flex-col overflow-hidden text-[#f0eee6] shadow-2xl",
        // Mobile bottom sheet (max 52dvh, rounded top)
        "inset-x-2 bottom-2 max-h-[52dvh] rounded-2xl",
        // Desktop right slide-over (~450px wide, 16-20px inset, clears top bar & bottom dock)
        "md:inset-x-auto md:top-20 md:right-5 md:bottom-20 md:max-h-none md:w-[452px]",
        className,
      )}
    >
      {/* Header */}
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#f0eee6]/12 px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="min-w-0">
          <h2 className="font-heading text-lg leading-tight font-medium tracking-tight text-[#f0eee6] sm:text-xl">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-xs text-[#b6afa1]">{subtitle}</p>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${title} drawer`}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-[#f0eee6]/15 bg-[#f0eee6]/5 text-[#f0eee6]/85 transition-colors hover:border-[#d97757]/60 hover:bg-[#f0eee6]/10 hover:text-[#f0eee6]"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>

      {headerExtra && (
        <div className="shrink-0 border-b border-[#f0eee6]/10 px-4 py-2 sm:px-5">
          {headerExtra}
        </div>
      )}

      {/* Scrollable Body */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
        {children}
      </div>
    </aside>
  );
}
