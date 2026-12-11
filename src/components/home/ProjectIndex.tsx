import type { ResolvedHomeProjectIndexSection } from "@/lib/sanity/fallback-data";
import { ProjectBlock } from "./ProjectBlock";

type ProjectIndexProps = {
  section: ResolvedHomeProjectIndexSection;
  projectLinksEnabled: boolean;
};

export function ProjectIndex({
  section,
  projectLinksEnabled,
}: ProjectIndexProps) {
  const projects = section.resolvedProjects ?? [];

  if (!projects.length) return null;

  return (
    <section data-home-section="index" className="relative z-30">
      {projects.map((item) => (
        <ProjectBlock
          key={item.project._id}
          item={item}
          projectLinksEnabled={projectLinksEnabled}
        />
      ))}
    </section>
  );
}
