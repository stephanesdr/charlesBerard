import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Project } from "@/lib/sanity/fallback-data";
import { projectCoverMedia } from "@/lib/sanity/media";
import { CustomPortableText } from "@/components/portable-text/CustomPortableText";
import { Media, MediaGallery } from "@/components/media/Media";

type ProjectDetailProps = {
  project: Project;
};

export function ProjectDetail({ project }: ProjectDetailProps) {
  return (
    <article className="container mb-5">
      <section
        className={cn(
          "layout-grid highlight-img-txtnarrow",
          "mb-5 border-b border-ink/20 pb-5",
        )}
      >
        <div className="content-type-column">
          {project.services?.join(", ") || "Project"}
        </div>
        <div className="content-column">
          <h1 className="mb-4 text-2xl font-normal leading-tight text-ink lg:text-3xl">
            {project.title}
          </h1>
          {project.projectStatus === "concept" && (
            <p className="mb-4 text-xs font-bold uppercase tracking-wide text-ink/50">
              Concept — proposal presented, project not selected
            </p>
          )}
          <Media
            item={projectCoverMedia(project)}
            placeholderLabel={project.title}
            lightbox
            priority
            sizes="(max-width: 600px) 94vw, 60vw"
          />
        </div>
        <div className="description-column text-ink">
          {project.summary && <p className="mb-4">{project.summary}</p>}
          {project.services && (
            <ul className="m-0 list-none space-y-1 p-0 text-ink-muted">
              {project.services.map((service) => (
                <li key={service}>{service}</li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="layout-grid mb-5">
        <div className="content-type-column">Text</div>
        <div className="content-column">
          <CustomPortableText value={project.body} />
        </div>
      </section>

      <section className="layout-grid mb-5">
        <div className="content-type-column">Gallery</div>
        <div className="content-column">
          <MediaGallery items={project.gallery} title={project.title} />
        </div>
      </section>

      <section className="layout-grid border-t border-ink/20 pt-5">
        <div className="content-type-column">Navigation</div>
        <div className="content-column">
          <Link
            href="/"
            className="text-sm font-bold text-ink no-underline transition-colors hover:text-brand"
          >
            ← All projects
          </Link>
        </div>
      </section>
    </article>
  );
}
