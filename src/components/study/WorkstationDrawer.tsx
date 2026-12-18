"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, FolderGit2, Mail, Terminal } from "lucide-react";

import { Icons } from "@/components/common/icons";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import type { WorkstationTab } from "@/lib/study/types";
import { cn } from "@/lib/utils";
import { StudyDrawer } from "./StudyDrawer";

interface WorkstationDrawerProps {
  open: boolean;
  activeTab: WorkstationTab;
  selectedProjectSlug: string | null;
  onChangeTab: (tab: WorkstationTab) => void;
  onSelectProject: (slug: string | null) => void;
  onClose: () => void;
}

const CONTACT_LINKS = [
  {
    label: "Email",
    handle: profile.email,
    href: `mailto:${profile.email}`,
    icon: Icons.mail,
  },
  {
    label: "GitHub",
    handle: "github.com/yutsz1203",
    href: profile.githubUrl,
    icon: Icons.github,
  },
  {
    label: "LinkedIn",
    handle: "linkedin.com/in/mervin-yu",
    href: profile.linkedinUrl,
    icon: Icons.linkedin,
  },
  {
    label: "LeetCode",
    handle: "leetcode.com/u/yutsz",
    href: profile.leetcodeUrl,
    icon: Icons.leetcode,
  },
] as const;

export function WorkstationDrawer({
  open,
  activeTab,
  selectedProjectSlug,
  onChangeTab,
  onSelectProject,
  onClose,
}: WorkstationDrawerProps) {
  return (
    <StudyDrawer
      open={open}
      title="Workstation"
      subtitle="Quant models, data pipelines & direct links"
      onClose={onClose}
      headerExtra={
        <div
          role="tablist"
          aria-label="Workstation sections"
          className="flex items-center gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "projects"}
            onClick={() => onChangeTab("projects")}
            className={cn(
              "inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-medium transition-colors",
              activeTab === "projects"
                ? "bg-[#d97757] text-[#161412]"
                : "bg-[#f0eee6]/5 text-[#b6afa1] hover:bg-[#f0eee6]/10 hover:text-[#f0eee6]",
            )}
          >
            <Terminal className="size-3.5" aria-hidden />
            <span>Projects ({projects.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "contact"}
            onClick={() => onChangeTab("contact")}
            className={cn(
              "inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-medium transition-colors",
              activeTab === "contact"
                ? "bg-[#d97757] text-[#161412]"
                : "bg-[#f0eee6]/5 text-[#b6afa1] hover:bg-[#f0eee6]/10 hover:text-[#f0eee6]",
            )}
          >
            <Mail className="size-3.5" aria-hidden />
            <span>Contact & Links</span>
          </button>
        </div>
      }
    >
      {activeTab === "projects" ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 pb-1">
            <p className="font-mono text-[11px] tracking-wider text-[#b6afa1] uppercase">
              Featured & Selected Work
            </p>
            <Link
              href="/projects"
              className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-[#e0a96d] no-underline transition-colors hover:text-[#f0eee6] hover:underline"
            >
              <span>Open full archive</span>
              <ArrowUpRight className="size-3.5" aria-hidden />
            </Link>
          </div>

          <ul className="space-y-3">
            {projects.map((project) => {
              const isSelected = selectedProjectSlug === project.slug;
              return (
                <li
                  key={project.slug}
                  onMouseEnter={() => onSelectProject(project.slug)}
                  onFocus={() => onSelectProject(project.slug)}
                  className={cn(
                    "rounded-xl border p-3.5 transition-colors",
                    isSelected
                      ? "border-[#d97757]/70 bg-[#2a231e]/90"
                      : "border-[#f0eee6]/10 bg-[#1c1815]/80 hover:border-[#f0eee6]/25",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-heading text-base font-medium text-[#f0eee6]">
                      {project.name}
                    </h3>
                    {project.featured && (
                      <span className="shrink-0 rounded-full bg-[#2f6f52]/30 px-2 py-0.5 font-mono text-[10px] text-[#7fd4ab]">
                        Featured
                      </span>
                    )}
                  </div>

                  {project.image && (
                    <div className="relative mt-2.5 aspect-[16/10] w-full overflow-hidden rounded-lg border border-[#f0eee6]/10 bg-[#12100e]">
                      <Image
                        src={project.image.src}
                        alt={project.image.alt}
                        fill
                        sizes="(max-width: 768px) 92vw, 410px"
                        className="object-cover"
                      />
                    </div>
                  )}

                  <p className="mt-2.5 text-xs leading-relaxed text-[#c9c2b5]">
                    {project.blurb}
                  </p>

                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {project.tech.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-[#f0eee6]/10 bg-[#f0eee6]/5 px-2 py-0.5 font-mono text-[10px] text-[#b6afa1]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  {(project.liveUrl || project.repoUrl) && (
                    <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[#f0eee6]/10 pt-2.5">
                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-[#e0a96d] no-underline hover:underline"
                        >
                          <span>Live Demo</span>
                          <ArrowUpRight className="size-3.5" aria-hidden />
                        </a>
                      )}
                      {project.repoUrl && (
                        <a
                          href={project.repoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-[#b6afa1] no-underline hover:text-[#f0eee6] hover:underline"
                        >
                          <FolderGit2 className="size-3.5" aria-hidden />
                          <span>Source</span>
                        </a>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#f0eee6]/12 bg-[#1c1815]/80 p-4">
            <p className="font-mono text-[11px] tracking-wider text-[#e0a96d] uppercase">
              Get in touch
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#d9d3c7]">
              Always happy to talk about quantitative modeling, football
              analytics, data engineering, or interesting engineering roles.
            </p>
          </div>

          <ul className="space-y-2">
            {CONTACT_LINKS.map(({ label, handle, href, icon: Icon }) => {
              const isMail = href.startsWith("mailto:");
              return (
                <li key={label}>
                  <a
                    href={href}
                    target={isMail ? undefined : "_blank"}
                    rel={isMail ? undefined : "noreferrer"}
                    className="flex min-h-[52px] items-center justify-between gap-3 rounded-xl border border-[#f0eee6]/12 bg-[#1c1815]/80 px-4 py-3 text-[#f0eee6] no-underline transition-colors hover:border-[#d97757]/60 hover:bg-[#2a231e]/90"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 items-center justify-center rounded-lg bg-[#f0eee6]/8 text-[#e0a96d]">
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <div>
                        <p className="text-sm font-medium">{label}</p>
                        <p className="font-mono text-xs text-[#b6afa1]">
                          {handle}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight
                      className="size-4 text-[#b6afa1]"
                      aria-hidden
                    />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </StudyDrawer>
  );
}
