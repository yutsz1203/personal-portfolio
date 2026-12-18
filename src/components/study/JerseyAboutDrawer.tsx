"use client";

import Image from "next/image";
import { Shirt } from "lucide-react";

import { jerseys } from "@/content/jerseys";
import { profile } from "@/content/profile";
import { cn } from "@/lib/utils";
import { StudyDrawer } from "./StudyDrawer";

interface JerseyAboutDrawerProps {
  open: boolean;
  selectedJerseyId: string | null;
  onSelectJersey: (id: string | null) => void;
  onClose: () => void;
}

export function JerseyAboutDrawer({
  open,
  selectedJerseyId,
  onSelectJersey,
  onClose,
}: JerseyAboutDrawerProps) {
  return (
    <StudyDrawer
      open={open}
      title="About & Jersey Wall"
      subtitle="Mervin Yu · Framed shirts on the study wall"
      onClose={onClose}
    >
      <div className="space-y-5">
        {/* Bio Card */}
        <section className="rounded-xl border border-[#f0eee6]/12 bg-[#1c1815]/85 p-4">
          <div className="flex items-center gap-3.5">
            <div className="relative size-14 shrink-0 overflow-hidden rounded-full border border-[#f0eee6]/20">
              <Image
                src={profile.photo.src}
                alt={profile.photo.alt}
                fill
                sizes="56px"
                className="object-cover"
              />
            </div>
            <div>
              <h3 className="font-heading text-base font-medium text-[#f0eee6]">
                {profile.name}
              </h3>
              <p className="text-xs text-[#e0a96d]">{profile.title}</p>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#d9d3c7]">
            {profile.summary.map((segment, index) => {
              const content = segment.bold ? (
                <strong key={index} className="font-semibold text-[#f0eee6]">
                  {segment.text}
                </strong>
              ) : (
                segment.text
              );

              if (segment.href) {
                return (
                  <a
                    key={index}
                    href={segment.href}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#e0a96d] underline underline-offset-2 hover:text-[#f0eee6]"
                  >
                    {content}
                  </a>
                );
              }
              return <span key={index}>{content}</span>;
            })}
          </p>
        </section>

        {/* Framed Jerseys */}
        <section aria-labelledby="study-jerseys-heading">
          <div className="mb-3 flex items-center gap-2 border-b border-[#f0eee6]/12 pb-2">
            <Shirt className="size-4 text-[#d97757]" aria-hidden />
            <h3
              id="study-jerseys-heading"
              className="font-mono text-xs tracking-wider text-[#e0a96d] uppercase"
            >
              Framed Shirts ({jerseys.length})
            </h3>
          </div>

          <ul className="space-y-2.5">
            {jerseys.map((jersey) => {
              const isSelected = selectedJerseyId === jersey.id;
              return (
                <li key={jersey.id}>
                  <button
                    type="button"
                    onClick={() =>
                      onSelectJersey(isSelected ? null : jersey.id)
                    }
                    className={cn(
                      "w-full rounded-xl border p-3.5 text-left transition-colors",
                      isSelected
                        ? "border-[#d97757]/80 bg-[#2a231e]/95"
                        : "border-[#f0eee6]/10 bg-[#1c1815]/80 hover:border-[#f0eee6]/25",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="size-3 shrink-0 rounded-full border border-[#f0eee6]/30"
                          style={{ backgroundColor: jersey.accentColor }}
                          aria-hidden
                        />
                        <span className="font-heading text-sm font-medium text-[#f0eee6]">
                          {jersey.clubOrTeam}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-[#b6afa1]">
                        {jersey.kitName}
                      </span>
                    </div>
                    {jersey.season && (
                      <p className="mt-1 font-mono text-[10px] tracking-wide text-[#e0a96d] uppercase">
                        {jersey.season}
                      </p>
                    )}
                    <p className="mt-1.5 text-xs leading-relaxed text-[#c9c2b5]">
                      {jersey.note}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </StudyDrawer>
  );
}
