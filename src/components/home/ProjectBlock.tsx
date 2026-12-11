import Link from "next/link";
import { stegaClean } from "@sanity/client/stega";
import type { ResolvedHomeProject } from "@/lib/sanity/fallback-data";
import { projectCoverMedia } from "@/lib/sanity/media";
import { Media } from "@/components/media/Media";
import { ProjectMediaRow } from "./ProjectMediaRow";

type ProjectBlockProps = {
  item: ResolvedHomeProject;
  projectLinksEnabled: boolean;
};

// Colonne sticky : moitié du conteneur sur mobile, 3/12 du conteneur (90rem max) dès `lg`.
const COVER_SIZES = "(min-width: 1100px) min(24vw, 21.5rem), 50vw";

export function ProjectBlock({ item, projectLinksEnabled }: ProjectBlockProps) {
  const { project, rows } = item;
  const slug = stegaClean(project.slug) || project.slug;
  const href = `/projets/${slug}`;
  const category =
    project.category ||
    project.services?.slice(0, 2).join(" — ") ||
    "Art direction";

  const cover = (
    <div className="relative" style={{ aspectRatio: "2 / 3" }}>
      <Media
        item={projectCoverMedia(project)}
        fill
        // Dans un lien, une cover vidéo reste un poster : pas de bouton imbriqué dans le lien.
        video={projectLinksEnabled ? "poster" : "player"}
        placeholderLabel={project.title}
        alt={`Cover — ${project.title}`}
        sizes={COVER_SIZES}
      />
    </div>
  );

  return (
    <article
      data-project-block
      className="container relative flex min-h-[140dvh] lg:min-h-[200dvh] flex-col gap-12 py-10  lg:py-section-y lg:flex-row lg:justify-between lg:gap-24 lg:py-0"
    >
      <header
        data-project-header
        className="flex w-full flex-col justify-end lg:sticky lg:top-0 lg:h-dvh lg:w-3/12 lg:pb-[15dvh]"
      >
        <h2 className="font-h2 m-0 uppercase text-ink">{project.title}</h2>
        <p className="mt-3 font-tag uppercase tracking-[0.6px] text-ink-muted">
          {category}
          {project.projectStatus === "concept" ? " — Concept" : ""}
        </p>
        {projectLinksEnabled ? (
          <Link
            href={href}
            aria-label={`View project ${project.title}`}
            data-project-link
            className="relative mt-8 block w-1/2 overflow-hidden lg:w-full"
          >
            <span className="sr-only">View project</span>
            {cover}
          </Link>
        ) : (
          <div
            data-project-cover
            className="relative mt-8 block w-1/2 overflow-hidden lg:w-full"
          >
            {cover}
          </div>
        )}
      </header>

      <div
        data-project-content
        className="flex w-full flex-col gap-20 lg:gap-project-row-gap lg:w-7/12 py-10 lg:py-section-y"
      >
        {rows.map((row) => (
          <ProjectMediaRow
            key={row._key}
            row={row}
            projectTitle={project.title}
          />
        ))}
      </div>
    </article>
  );
}
