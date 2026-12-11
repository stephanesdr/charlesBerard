import { cn } from "@/lib/utils";
import type { HomeMediaRow } from "@/lib/sanity/fallback-data";
import { Media } from "@/components/media/Media";
import { ProjectCaption } from "./ProjectCaption";

type ProjectMediaRowProps = {
  row: HomeMediaRow;
  projectTitle: string;
};

// Colonne médias : pleine largeur sur mobile, 7/12 du conteneur (90rem max) dès `lg`.
const SINGLE_SIZES = "(min-width: 1100px) min(56vw, 50rem), 100vw";
const PAIR_SIZES = "(min-width: 1100px) min(27vw, 24.5rem), 50vw";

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
                item={item}
                fill
                placeholderLabel={projectTitle}
                alt={item?.alt || `${projectTitle} — media ${index + 1}`}
                sizes={isPair ? PAIR_SIZES : SINGLE_SIZES}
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
