import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { projects } from "@/content/projects";
import type { ProjectRowEntry } from "@/components/sections/project-row";
import { Projects } from "@/components/sections/projects";
import { Reveal } from "@/components/motion/reveal";

const allProjectRows: ProjectRowEntry[] = projects
  .map(({ slug, name, blurb, image, tech, liveUrl, repoUrl }) => ({
    slug,
    name,
    blurb,
    image,
    tech,
    liveUrl,
    repoUrl,
  }));


export default function ProjectsPage() {
  return (
    <div className="px-6">
      <section className="mx-auto max-w-3xl pb-16">
        <div className="pt-4 pb-6">
          <Link
            href="/?room=1#projects"
            className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-muted-foreground no-underline transition-colors hover:text-foreground hover:underline"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            <span>Back to Hi-Fi</span>
          </Link>
        </div>
        <Reveal trigger="mount">
          <h2 className="mb-8 border-b border-border pb-3 font-heading text-subheading leading-subheading">
            Projects
          </h2>
        </Reveal>
        <Projects entries={allProjectRows} trigger="mount" />
      </section>
    </div>
  );
}