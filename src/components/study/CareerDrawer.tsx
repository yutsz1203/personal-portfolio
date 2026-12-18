"use client";

import Image from "next/image";
import { ArrowUpRight, Shield, Trophy, Users } from "lucide-react";

import { skillIcons } from "@/components/common/icons";
import { education } from "@/content/education";
import { experience } from "@/content/experience";
import { profile } from "@/content/profile";
import { skills } from "@/content/skills";
import { formatDateRange } from "@/lib/format-date";
import type { TacticalFormationId } from "@/lib/study/tacticalBoard";
import { cn } from "@/lib/utils";
import { StudyDrawer } from "./StudyDrawer";

interface CareerDrawerProps {
  open: boolean;
  activeFormation: TacticalFormationId;
  onFormationChange: (formation: TacticalFormationId) => void;
  onClose: () => void;
}

const EDUCATION_BADGES: Record<string, string> = {
  "The Chinese University of Hong Kong": "Academy · First Team",
  "Graz University of Technology, Austria": "European Loan · Austria",
  "La Salle College": "Youth Setup",
};

const TACTICAL_ZONES: readonly {
  id: TacticalFormationId;
  zoneLabel: string;
  shape: string;
  subtitle: string;
  groupLabels: readonly string[];
}[] = [
  {
    id: "skills-attack",
    zoneLabel: "Final Third",
    shape: "4-3-3 Attack",
    subtitle: "Modeling, pipelines & prediction",
    groupLabels: ["Data & ML"],
  },
  {
    id: "skills-midfield",
    zoneLabel: "Midfield Engine",
    shape: "4-4-2 Diamond",
    subtitle: "Core languages & full-stack build",
    groupLabels: ["Languages", "Web Development"],
  },
  {
    id: "skills-defense",
    zoneLabel: "Backline",
    shape: "5-3-2 Block",
    subtitle: "Storage, tooling & deployment",
    groupLabels: ["Databases", "Tools & Infrastructure"],
  },
];

export function CareerDrawer({
  open,
  activeFormation,
  onFormationChange,
  onClose,
}: CareerDrawerProps) {
  return (
    <StudyDrawer
      open={open}
      title="Player Profile & Tactical Board"
      subtitle="Transfermarkt-style career ledger, academy & pitch zones"
      onClose={onClose}
    >
      <div className="space-y-6">
        {/* Player / Analyst Bio Card */}
        <section
          aria-label="Analyst profile"
          className="rounded-xl border border-[#e0a96d]/25 bg-gradient-to-br from-[#231d19]/95 to-[#171412]/95 p-3.5"
        >
          <div className="flex items-center gap-3">
            <div className="relative size-12 shrink-0 overflow-hidden rounded-lg border border-[#e0a96d]/35 bg-[#12100e]">
              <Image
                src={profile.photo.src}
                alt={profile.photo.alt}
                fill
                sizes="48px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading text-base font-semibold text-[#f0eee6]">
                  {profile.name}
                </h3>
                <span className="rounded-full border border-[#2f6f52]/60 bg-[#2f6f52]/20 px-2 py-0.5 font-mono text-[10px] tracking-wider text-[#8fd4b0] uppercase">
                  HKSAR · Free Agent
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#e0a96d]">{profile.title}</p>
            </div>
          </div>

          <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-[#f0eee6]/10 pt-2.5 text-[11px]">
            <div>
              <dt className="font-mono text-[9px] tracking-wider text-[#8b8477] uppercase">
                Position
              </dt>
              <dd className="mt-0.5 font-medium text-[#f0eee6]">
                Quant / Data Sci
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[9px] tracking-wider text-[#8b8477] uppercase">
                Academy
              </dt>
              <dd className="mt-0.5 font-medium text-[#f0eee6]">
                CUHK · 1st Hons
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[9px] tracking-wider text-[#8b8477] uppercase">
                Focus
              </dt>
              <dd className="mt-0.5 font-medium text-[#f0eee6]">
                Markets & Football
              </dd>
            </div>
          </dl>
        </section>

        {/* Club History / Match Log (Experience) */}
        <section
          aria-labelledby="study-exp-heading"
          onMouseEnter={() => onFormationChange("experience")}
        >
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#f0eee6]/12 pb-2">
            <div className="flex items-center gap-2">
              <Trophy className="size-4 text-[#d97757]" aria-hidden />
              <h3
                id="study-exp-heading"
                className="font-mono text-xs tracking-wider text-[#e0a96d] uppercase"
              >
                Club History & Match Log
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onFormationChange("experience")}
              className={cn(
                "rounded-full px-2 py-0.5 font-mono text-[10px] transition-colors",
                activeFormation === "experience"
                  ? "bg-[#d97757] text-[#161412]"
                  : "border border-[#f0eee6]/15 text-[#b6afa1] hover:text-[#f0eee6]",
              )}
            >
              4-2-3-1
            </button>
          </div>

          <ol className="space-y-2.5">
            {experience.map((item, idx) => (
              <li
                key={`${item.company}-${item.dates.start}`}
                className="rounded-xl border border-[#f0eee6]/10 bg-[#1c1815]/85 p-3.5 transition-colors hover:border-[#d97757]/40"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] tracking-wider text-[#e0a96d] uppercase">
                    Season {formatDateRange(item.dates)}
                  </span>
                  <span className="rounded bg-[#f0eee6]/7 px-1.5 py-0.5 font-mono text-[10px] text-[#b6afa1]">
                    {idx === 0
                      ? "Latest Spell"
                      : `Spell #${experience.length - idx}`}
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
                  {item.companyUrl ? (
                    <a
                      href={item.companyUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-heading text-base font-medium text-[#f0eee6] no-underline hover:text-[#e0a96d] hover:underline"
                    >
                      <span>{item.company}</span>
                      <ArrowUpRight className="size-3.5" aria-hidden />
                    </a>
                  ) : (
                    <span className="font-heading text-base font-medium text-[#f0eee6]">
                      {item.company}
                    </span>
                  )}
                  <span className="text-xs font-medium text-[#d97757]">
                    {item.role}
                  </span>
                </div>

                <ul className="mt-2 space-y-1 text-xs leading-relaxed text-[#c9c2b5]">
                  {item.highlights.map((bullet) => (
                    <li key={bullet}>• {bullet}</li>
                  ))}
                </ul>

                {item.tech.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {item.tech.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-[#f0eee6]/10 bg-[#f0eee6]/5 px-2 py-0.5 font-mono text-[10px] text-[#b6afa1]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ol>
        </section>

        {/* Academy & Loan Spell (Education) */}
        <section
          aria-labelledby="study-edu-heading"
          onMouseEnter={() => onFormationChange("education")}
        >
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#f0eee6]/12 pb-2">
            <div className="flex items-center gap-2">
              <Shield className="size-4 text-[#d97757]" aria-hidden />
              <h3
                id="study-edu-heading"
                className="font-mono text-xs tracking-wider text-[#e0a96d] uppercase"
              >
                Academy & Loan Spell
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onFormationChange("education")}
              className={cn(
                "rounded-full px-2 py-0.5 font-mono text-[10px] transition-colors",
                activeFormation === "education"
                  ? "bg-[#d97757] text-[#161412]"
                  : "border border-[#f0eee6]/15 text-[#b6afa1] hover:text-[#f0eee6]",
              )}
            >
              3-5-2
            </button>
          </div>

          <ol className="space-y-2.5">
            {education.map((item) => {
              const badge = EDUCATION_BADGES[item.institution];
              return (
                <li
                  key={`${item.institution}-${item.dates.start}`}
                  className="rounded-xl border border-[#f0eee6]/10 bg-[#1c1815]/85 p-3.5 transition-colors hover:border-[#d97757]/40"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {badge && (
                      <span className="rounded-full border border-[#e0a96d]/25 bg-[#e0a96d]/10 px-2 py-0.5 font-mono text-[10px] text-[#e0a96d]">
                        {badge}
                      </span>
                    )}
                    <span className="font-mono text-[11px] text-[#b6afa1]">
                      {formatDateRange(item.dates)}
                    </span>
                  </div>

                  <div className="mt-1.5">
                    {item.institutionUrl ? (
                      <a
                        href={item.institutionUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-heading text-base font-medium text-[#f0eee6] no-underline hover:text-[#e0a96d] hover:underline"
                      >
                        <span>{item.institution}</span>
                        <ArrowUpRight className="size-3.5" aria-hidden />
                      </a>
                    ) : (
                      <span className="font-heading text-base font-medium text-[#f0eee6]">
                        {item.institution}
                      </span>
                    )}
                  </div>

                  <p className="mt-0.5 text-xs text-[#d9d3c7]">
                    {item.classification
                      ? `${item.degree}, ${item.classification}`
                      : item.degree}
                  </p>
                  {item.highlights && item.highlights.length > 0 && (
                    <ul className="mt-1.5 space-y-1 text-xs text-[#b6afa1]">
                      {item.highlights.map((bullet) => (
                        <li key={bullet}>• {bullet}</li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        {/* Tactical Shape (Pitch-Zone Skills) */}
        <section aria-labelledby="study-skills-heading">
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#f0eee6]/12 pb-2">
            <div className="flex items-center gap-2">
              <Users className="size-4 text-[#d97757]" aria-hidden />
              <h3
                id="study-skills-heading"
                className="font-mono text-xs tracking-wider text-[#e0a96d] uppercase"
              >
                Tactical Shape · Skills
              </h3>
            </div>
            <span className="font-mono text-[10px] text-[#8b8477]">
              Tap zone to shift board
            </span>
          </div>

          <div className="mb-3 grid grid-cols-3 gap-1.5">
            {TACTICAL_ZONES.map((tz) => {
              const active = activeFormation === tz.id;
              return (
                <button
                  key={tz.id}
                  type="button"
                  onClick={() => onFormationChange(tz.id)}
                  onMouseEnter={() => onFormationChange(tz.id)}
                  className={cn(
                    "min-h-[44px] rounded-lg border px-2 py-1.5 text-left transition-colors",
                    active
                      ? "border-[#d97757] bg-[#d97757]/18 text-[#f0eee6]"
                      : "border-[#f0eee6]/12 bg-[#1c1815]/80 text-[#b6afa1] hover:border-[#f0eee6]/25 hover:text-[#f0eee6]",
                  )}
                >
                  <span className="block font-mono text-[10px] font-semibold tracking-wider text-[#e0a96d] uppercase">
                    {tz.zoneLabel}
                  </span>
                  <span className="mt-0.5 block text-[10px] text-[#c9c2b5]">
                    {tz.shape}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="space-y-3">
            {TACTICAL_ZONES.map((tz) => {
              const active = activeFormation === tz.id;
              const zoneGroups = skills.filter((g) =>
                tz.groupLabels.includes(g.label),
              );
              return (
                <div
                  key={tz.id}
                  onMouseEnter={() => onFormationChange(tz.id)}
                  className={cn(
                    "rounded-xl border p-3 transition-colors",
                    active
                      ? "border-[#d97757]/60 bg-[#251f1b]/90"
                      : "border-[#f0eee6]/10 bg-[#1c1815]/70",
                  )}
                >
                  <div className="mb-2 flex items-baseline justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold tracking-wider text-[#e0a96d] uppercase">
                      {tz.zoneLabel}
                    </span>
                    <span className="text-[11px] text-[#8b8477]">
                      {tz.subtitle}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {zoneGroups.map((group) => (
                      <div key={group.label}>
                        <p className="mb-1.5 text-[11px] font-medium text-[#b6afa1]">
                          {group.label}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {group.skills.map((skill) => {
                            const Icon = skillIcons[skill.slug];
                            return (
                              <span
                                key={skill.slug}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#f0eee6]/10 bg-[#161412]/80 px-2.5 py-1 text-xs text-[#f0eee6]/90"
                              >
                                <Icon
                                  className="size-3.5 text-[#e0a96d]"
                                  aria-hidden
                                />
                                <span>{skill.name}</span>
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </StudyDrawer>
  );
}
