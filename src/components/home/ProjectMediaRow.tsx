import { cn } from "@/lib/utils";
import type { HomeMediaRow } from "@/lib/sanity/fallback-data";
import { Media } from "@/components/media/Media";
import { ProjectCaption } from "./ProjectCaption";

type ProjectMediaRowProps = {
  row: HomeMediaRow;
  projectTitle: string;
};

export function ProjectMediaRow({ row, projectTitle }: ProjectMediaRowProps) {
  const isPair = row.layout === "pair";
  const media = row.media ?? [];
  const slots = isPair ? [media[0] ?? null, media[1] ?? null] : [media[0] ?? null];
  const ratio = isPair ? "0.77 / 1" : "1.65 / 1";

  return (
    <div data-media-row={row.layout} className="w-full">
      <div
        className={cn(
          "flex",
          isPair ? "gap-6 lg:gap-8" : "flex-col",
        )}
      >
        {slots.map((item, index) => (
          <div
            key={`${row._key}-${index}`}
            className={cn(
              "relative overflow-hidden",
              isPair && "flex-1",
              isPair &&
                index === 1 &&
                "-translate-y-0 lg:-translate-y-project-row-stagger",
            )}
            style={{ aspectRatio: ratio }}
          >
            <div className="absolute inset-0">
              <Media
                image={item}
                fill
                ratio={ratio}
                placeholderLabel={projectTitle}
                alt={`${projectTitle} — media ${index + 1}`}
                sizes={
                  isPair
                    ? "(max-width: 1100px) 50vw, 30vw"
                    : "(max-width: 1100px) 100vw, 60vw"
                }
                className="h-full w-full"
              />
            </div>
          </div>
        ))}
      </div>
      <ProjectCaption caption={row.caption} />
    </div>
  );
}
