"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react";

import { BEST_XI_PRESETS } from "@/content/bestXI";
import { education } from "@/content/education";
import { experience } from "@/content/experience";
import { FEATURED_SHELF_BOOK_TITLES, jerseys } from "@/content/jerseys";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { skills } from "@/content/skills";
import type { MacBookTab, StudyCaptionState, ZoneId } from "@/lib/study/types";
import { cn } from "@/lib/utils";

interface MobileInspectionSheetProps {
  activeZone: ZoneId;
  caption: StudyCaptionState | null;
  aboutTab: MacBookTab;
  selectedProjectSlug: string | null;
  bestXIPresetIdx: number;
  onSelectZone: (zone: ZoneId) => void;
  onSelectAboutTab: (tab: MacBookTab) => void;
  onSelectProject: (slug: string | null) => void;
  onSelectSkillCategory: (idx: number) => void;
  onCycleBook: (dir: -1 | 1) => void;
  onCycleCollection: (dir: -1 | 1) => void;
  onSelectBestXIPreset: (idx: number) => void;
}

export function MobileInspectionSheet({
  activeZone,
  caption,
  aboutTab,
  selectedProjectSlug,
  bestXIPresetIdx,
  onSelectZone,
  onSelectAboutTab,
  onSelectProject,
  onSelectSkillCategory,
  onCycleBook,
  onCycleCollection,
  onSelectBestXIPreset,
}: MobileInspectionSheetProps) {
  const [expanded, setExpanded] = useState(false);
  const [skillTab, setSkillTab] = useState(0);
  const [copied, setCopied] = useState(false);

  if (activeZone === "overview") return null;

  const isCollections =
    activeZone === "collections-jerseys" ||
    activeZone === "collections-tickets" ||
    activeZone === "collections-bestxi";

  const activeProject = selectedProjectSlug
    ? projects.find((p) => p.slug === selectedProjectSlug) ?? projects[0]
    : null;

  return (
    <aside
      aria-label="Zone details"
      className={cn(
        "study-hifi-glass-strong pointer-events-auto fixed inset-x-3 bottom-14 z-30 flex flex-col rounded-2xl text-[#f0eee6] shadow-2xl transition-all md:hidden",
        expanded ? "max-h-[44dvh]" : "max-h-[30dvh]",
      )}
    >
      <div className="flex items-center justify-between border-b border-[#f0eee6]/10 px-3.5 py-2">
        <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-[#e0a96d] uppercase">
          {activeZone === "about" && "MACBOOK · SCOUTING DOSSIER"}
          {activeZone === "projects" && "TRADING DESK · PROJECTS"}
          {activeZone === "skills" && "SQUAD SHEET · SKILLS"}
          {activeZone === "books" && `READING STACK (${FEATURED_SHELF_BOOK_TITLES.length})`}
          {activeZone === "collections-jerseys" && `JERSEYS & SCARVES (${jerseys.length})`}
          {activeZone === "collections-tickets" && "MATCH TICKET PINBOARD"}
          {activeZone === "collections-bestxi" && "MY BEST XI · TACTICAL BOARD"}
        </span>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-label={expanded ? "Collapse panel" : "Expand panel"}
          className="rounded-full p-1 text-[#b6afa1] hover:bg-[#f0eee6]/10"
        >
          {expanded ? (
            <ChevronDown className="size-4" aria-hidden />
          ) : (
            <ChevronUp className="size-4" aria-hidden />
          )}
        </button>
      </div>

      <div className="overflow-y-auto px-3.5 py-2.5 pb-3 text-xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {activeZone === "about" && (
          <div className="space-y-2.5">
            <div className="flex gap-1">
              {(["profile", "career", "online"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onSelectAboutTab(t)}
                  className={cn(
                    "rounded-full px-2.5 py-1 font-mono text-[10px] uppercase",
                    aboutTab === t
                      ? "bg-[#d97757] font-semibold text-[#161412]"
                      : "bg-[#f0eee6]/8 text-[#b6afa1]",
                  )}
                >
                  {t === "career" ? "CAREER & EDU" : t}
                </button>
              ))}
            </div>

            {aboutTab === "profile" && (
              <p className="leading-relaxed text-[#dcd6c9]">
                {profile.summary.map((s) => s.text).join("")}
              </p>
            )}

            {aboutTab === "career" && (
              <div className="space-y-2">
                {experience.map((exp) => (
                  <div
                    key={exp.company}
                    className="rounded-lg bg-[#f0eee6]/5 px-2.5 py-1.5"
                  >
                    <p className="font-semibold text-[#f0eee6]">
                      {exp.role} · {exp.company}
                    </p>
                    <p className="font-mono text-[10px] text-[#e0a96d]">
                      {exp.dates.start} → {exp.dates.end ?? "Present"}
                    </p>
                  </div>
                ))}
                {education.map((edu) => (
                  <div
                    key={edu.institution}
                    className="rounded-lg bg-[#f0eee6]/5 px-2.5 py-1.5"
                  >
                    <p className="font-semibold text-[#f0eee6]">
                      {edu.institution}
                    </p>
                    <p className="text-[11px] text-[#b6afa1]">
                      {edu.degree}
                      {edu.classification ? ` · ${edu.classification}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {aboutTab === "online" && (
              <div className="flex flex-wrap gap-1.5">
                <a
                  href={profile.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-[#f0eee6]/10 px-3 py-1.5 font-mono text-[11px] text-[#f0eee6]"
                >
                  GitHub ↗
                </a>
                <a
                  href={profile.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-[#f0eee6]/10 px-3 py-1.5 font-mono text-[11px] text-[#f0eee6]"
                >
                  LinkedIn ↗
                </a>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(profile.email);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1800);
                  }}
                  className="rounded-full bg-[#d97757]/25 px-3 py-1.5 font-mono text-[11px] text-[#e0a96d]"
                >
                  {copied ? "Email Copied ✓" : "Copy Email"}
                </button>
              </div>
            )}
          </div>
        )}

        {activeZone === "projects" && (
          <div className="space-y-2.5">
            <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button
                type="button"
                onClick={() => onSelectProject(null)}
                className={cn(
                  "shrink-0 rounded-full px-2.5 py-1 font-mono text-[10px] uppercase",
                  !activeProject
                    ? "bg-[#d97757] font-semibold text-[#161412]"
                    : "bg-[#f0eee6]/8 text-[#b6afa1]",
                )}
              >
                LIVE ODDS
              </button>
              {projects.slice(0, 6).map((p, idx) => (
                <button
                  key={p.slug}
                  type="button"
                  onClick={() => onSelectProject(p.slug)}
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-1 font-mono text-[10px] uppercase",
                    activeProject?.slug === p.slug
                      ? "bg-[#d97757] font-semibold text-[#161412]"
                      : "bg-[#f0eee6]/8 text-[#b6afa1]",
                  )}
                >
                  0{idx + 1} · {p.name.split(" ")[0]}
                </button>
              ))}
            </div>

            {activeProject ? (
              <div>
                <p className="font-heading text-sm font-semibold text-[#f0eee6]">
                  {activeProject.name}
                </p>
                <p className="mt-1 leading-relaxed text-[#dcd6c9]">
                  {activeProject.blurb}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {activeProject.liveUrl && (
                    <a
                      href={activeProject.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-[11px] font-semibold text-[#d97757]"
                    >
                      LIVE DEMO ↗
                    </a>
                  )}
                  {activeProject.repoUrl && (
                    <a
                      href={activeProject.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-[11px] text-[#e0a96d]"
                    >
                      GITHUB ↗
                    </a>
                  )}
                  <Link
                    href="/projects"
                    className="font-mono text-[11px] text-[#b6afa1]"
                  >
                    ALL PROJECTS ↗
                  </Link>
                </div>
              </div>
            ) : (
              <p className="leading-relaxed text-[#b6afa1]">
                Viewing live 1X2 & Asian Handicap devig ladder. Tap a numbered
                dossier pill above (01–06) to pull it from the rack.
              </p>
            )}
          </div>
        )}

        {activeZone === "skills" && (
          <div className="space-y-2">
            <div className="flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {["ALL", ...skills.map((s) => s.label)].map((lbl, idx) => (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => {
                    setSkillTab(idx);
                    onSelectSkillCategory(idx);
                  }}
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-1 font-mono text-[10px] uppercase",
                    skillTab === idx
                      ? "bg-[#d97757] font-semibold text-[#161412]"
                      : "bg-[#f0eee6]/8 text-[#b6afa1]",
                  )}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(skillTab === 0
                ? skills.flatMap((g) => g.skills)
                : skills[skillTab - 1]?.skills ?? []
              ).map((sk) => (
                <span
                  key={sk.slug}
                  className="rounded-md bg-[#f0eee6]/8 px-2 py-0.5 font-mono text-[10px] text-[#f0eee6]"
                >
                  {sk.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {(activeZone === "books" || isCollections) && (
          <div className="space-y-2">
            {isCollections && (
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {(
                  [
                    { id: "collections-jerseys", label: "Jerseys" },
                    { id: "collections-tickets", label: "Tickets" },
                    { id: "collections-bestxi", label: "Best XI" },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => onSelectZone(sub.id)}
                    className={cn(
                      "rounded-full px-2.5 py-1 font-mono text-[10px] uppercase",
                      activeZone === sub.id
                        ? "bg-[#d97757] font-semibold text-[#161412]"
                        : "bg-[#f0eee6]/8 text-[#b6afa1]",
                    )}
                  >
                    {sub.label}
                  </button>
                ))}
                {activeZone === "collections-bestxi" &&
                  BEST_XI_PRESETS.map((p, i) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectBestXIPreset(i)}
                      className={cn(
                        "rounded-full px-2 py-1 font-mono text-[10px] uppercase",
                        bestXIPresetIdx === i
                          ? "border border-[#e0a96d] text-[#e0a96d]"
                          : "text-[#8b8477]",
                      )}
                    >
                      {p.label}
                    </button>
                  ))}
              </div>
            )}

            {caption && (
              <div>
                <p className="font-heading text-sm font-semibold text-[#f0eee6]">
                  {caption.title}
                </p>
                {caption.subtitle && (
                  <p className="font-mono text-[10px] text-[#b6afa1]">
                    {caption.subtitle}
                  </p>
                )}
                <p className="mt-1 leading-relaxed text-[#dcd6c9]">
                  {caption.body}
                </p>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    activeZone === "books"
                      ? onCycleBook(-1)
                      : onCycleCollection(-1)
                  }
                  className="inline-flex items-center gap-0.5 rounded-full bg-[#f0eee6]/10 px-2.5 py-1 font-mono text-[10px] uppercase"
                >
                  <ChevronLeft className="size-3" aria-hidden />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    activeZone === "books"
                      ? onCycleBook(1)
                      : onCycleCollection(1)
                  }
                  className="inline-flex items-center gap-0.5 rounded-full bg-[#f0eee6]/10 px-2.5 py-1 font-mono text-[10px] uppercase"
                >
                  <span>Next</span>
                  <ChevronRight className="size-3" aria-hidden />
                </button>
              </div>

              {caption?.linkHref && caption.linkLabel && (
                <Link
                  href={caption.linkHref}
                  className="font-mono text-[10px] font-semibold text-[#d97757] uppercase"
                >
                  {caption.linkLabel}
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
