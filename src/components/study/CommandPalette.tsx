"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";

import { RADIO_STATIONS } from "@/content/audio";
import { BEST_XI_PRESETS } from "@/content/bestXI";
import { FEATURED_SHELF_BOOK_TITLES, jerseys } from "@/content/jerseys";
import { projects } from "@/content/projects";
import { skills } from "@/content/skills";
import { MATCH_TICKETS } from "@/content/tickets";
import type { ZoneId } from "@/lib/study/types";
import { cn } from "@/lib/utils";

interface CommandItem {
  id: string;
  group: string;
  label: string;
  detail: string;
  keywords: string;
  onRun: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onSelectZone: (zone: ZoneId) => void;
  onSelectProject: (slug: string) => void;
  onSelectBook: (title: string) => void;
  onSelectJersey: (id: string) => void;
  onSelectTicket: (index: number) => void;
  onSelectBestXIPreset: (index: number) => void;
  onToggleLamp: () => void;
  onToggleAudio: () => void;
  onSelectStation: (index: number) => void;
  onSwitchToLofi: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onSelectZone,
  onSelectProject,
  onSelectBook,
  onSelectJersey,
  onSelectTicket,
  onSelectBestXIPreset,
  onToggleLamp,
  onToggleAudio,
  onSelectStation,
  onSwitchToLofi,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo<CommandItem[]>(() => {
    const list: CommandItem[] = [
      {
        id: "nav-overview",
        group: "Navigation",
        label: "Hi-Fi Room Overview",
        detail: "Reset camera",
        keywords: "home overview reset hifi room",
        onRun: () => onSelectZone("overview"),
      },
      {
        id: "nav-about",
        group: "Navigation",
        label: "About — MacBook Scouting Dossier",
        detail: "#about",
        keywords: "about profile career education experience contact",
        onRun: () => onSelectZone("about"),
      },
      {
        id: "nav-projects",
        group: "Navigation",
        label: "Projects — Trading Desk & Programme Rack",
        detail: "#projects",
        keywords: "projects trading desk monitors odds xg",
        onRun: () => onSelectZone("projects"),
      },
      {
        id: "nav-skills",
        group: "Navigation",
        label: "Skills — Matchday Squad Sheet",
        detail: "#skills",
        keywords: "skills stack languages data ml",
        onRun: () => onSelectZone("skills"),
      },
      {
        id: "nav-books",
        group: "Navigation",
        label: "Books — Reading Stack",
        detail: "#books",
        keywords: "books reading stack library",
        onRun: () => onSelectZone("books"),
      },
      {
        id: "nav-jerseys",
        group: "Navigation",
        label: "Collections — Jerseys & Scarves",
        detail: "#collections",
        keywords: "collections jerseys shirts scarves wall",
        onRun: () => onSelectZone("collections-jerseys"),
      },
      {
        id: "nav-tickets",
        group: "Navigation",
        label: "Collections — Match Ticket Pinboard",
        detail: "#collections-tickets",
        keywords: "tickets stubs pinboard matches",
        onRun: () => onSelectZone("collections-tickets"),
      },
      {
        id: "nav-bestxi",
        group: "Navigation",
        label: "Collections — My Best XI Tactical Board",
        detail: "#collections-bestxi",
        keywords: "best xi tactical board lineup chelsea",
        onRun: () => onSelectZone("collections-bestxi"),
      },
    ];

    for (const proj of projects) {
      list.push({
        id: `proj-${proj.slug}`,
        group: "Projects",
        label: proj.name,
        detail: proj.tech.slice(0, 3).join(" · "),
        keywords: `project ${proj.name} ${proj.tech.join(" ")}`,
        onRun: () => {
          onSelectZone("projects");
          onSelectProject(proj.slug);
        },
      });
    }

    for (const group of skills) {
      list.push({
        id: `skill-${group.label}`,
        group: "Skills",
        label: `${group.label} (${group.skills.length})`,
        detail: group.skills.map((s) => s.name).join(", "),
        keywords: `skills ${group.label} ${group.skills.map((s) => s.name).join(" ")}`,
        onRun: () => onSelectZone("skills"),
      });
    }

    for (const title of FEATURED_SHELF_BOOK_TITLES) {
      list.push({
        id: `book-${title}`,
        group: "Books",
        label: title,
        detail: "Desk Reading Stack",
        keywords: `book ${title}`,
        onRun: () => {
          onSelectZone("books");
          onSelectBook(title);
        },
      });
    }

    for (const j of jerseys) {
      list.push({
        id: `jersey-${j.id}`,
        group: "Collections",
        label: `${j.clubOrTeam} — ${j.kitName}`,
        detail: j.season ?? "Kit Wall",
        keywords: `jersey kit ${j.clubOrTeam} ${j.kitName}`,
        onRun: () => {
          onSelectZone("collections-jerseys");
          onSelectJersey(j.id);
        },
      });
    }

    MATCH_TICKETS.forEach((tk, idx) => {
      list.push({
        id: `ticket-${tk.id}`,
        group: "Collections",
        label: tk.matchTitle,
        detail: `${tk.stadium} · ${tk.dateLabel}`,
        keywords: `ticket match ${tk.matchTitle} ${tk.stadium}`,
        onRun: () => {
          onSelectZone("collections-tickets");
          onSelectTicket(idx);
        },
      });
    });

    BEST_XI_PRESETS.forEach((preset, idx) => {
      list.push({
        id: `bestxi-${preset.id}`,
        group: "Collections",
        label: `${preset.label} (${preset.formation})`,
        detail: "Tactical Board Lineup",
        keywords: `best xi tactical ${preset.label}`,
        onRun: () => {
          onSelectZone("collections-bestxi");
          onSelectBestXIPreset(idx);
        },
      });
    });

    list.push(
      {
        id: "ctrl-lamp",
        group: "Controls",
        label: "Toggle Banker's Lamp",
        detail: "Desk lighting",
        keywords: "lamp light toggle",
        onRun: onToggleLamp,
      },
      {
        id: "ctrl-sound",
        group: "Controls",
        label: "Toggle Commentary Radio Sound",
        detail: "Play / Mute",
        keywords: "sound radio audio mute play",
        onRun: onToggleAudio,
      },
      ...RADIO_STATIONS.map((st, idx) => ({
        id: `ctrl-radio-${st.id}`,
        group: "Controls",
        label: `Tune Radio: ${st.label}`,
        detail: st.stationFreq,
        keywords: `radio station ${st.label} ${st.stationFreq}`,
        onRun: () => onSelectStation(idx),
      })),
      {
        id: "ctrl-lofi",
        group: "Controls",
        label: "Switch to Lo-Fi Reading Mode",
        detail: "?reading=1",
        keywords: "lofi reading mode editorial",
        onRun: onSwitchToLofi,
      },
    );

    return list;
  }, [
    onSelectBestXIPreset,
    onSelectBook,
    onSelectJersey,
    onSelectProject,
    onSelectStation,
    onSelectTicket,
    onSelectZone,
    onSwitchToLofi,
    onToggleAudio,
    onToggleLamp,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.detail.toLowerCase().includes(q) ||
          item.keywords.toLowerCase().includes(q),
      )
      .slice(0, 16);
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [open]);

  if (!open) return null;

  const safeIdx =
    filtered.length === 0 ? 0 : Math.min(activeIdx, filtered.length - 1);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-[14vh] backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="study-hifi-glass-strong w-full max-w-lg overflow-hidden rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-[#f0eee6]/12 px-4 py-3">
          <Search className="size-4 shrink-0 text-[#e0a96d]" aria-hidden />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                onClose();
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIdx((prev) =>
                  filtered.length ? (prev + 1) % filtered.length : 0,
                );
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIdx((prev) =>
                  filtered.length
                    ? (prev - 1 + filtered.length) % filtered.length
                    : 0,
                );
              } else if (e.key === "Enter" && filtered[safeIdx]) {
                e.preventDefault();
                filtered[safeIdx].onRun();
                onClose();
              }
            }}
            placeholder="Jump to zone, project, skill, book, kit, or radio..."
            className="w-full bg-transparent text-sm text-[#f0eee6] placeholder:text-[#8b8477] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-md p-1 text-[#8b8477] hover:bg-[#f0eee6]/10 hover:text-[#f0eee6]"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <ul className="max-h-[52vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <li className="px-3 py-6 text-center font-mono text-xs text-[#8b8477]">
              No matching room items or controls.
            </li>
          ) : (
            filtered.map((item, idx) => {
              const selected = idx === safeIdx;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => {
                      item.onRun();
                      onClose();
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                      selected
                        ? "bg-[#d97757]/20 text-[#f0eee6]"
                        : "text-[#dcd6c9] hover:bg-[#f0eee6]/6",
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {item.label}
                      </p>
                      <p className="truncate font-mono text-[11px] text-[#8b8477]">
                        {item.detail}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-[#f0eee6]/12 px-2 py-0.5 font-mono text-[10px] tracking-wider text-[#e0a96d] uppercase">
                      {item.group}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}
