import { stegaClean } from "@sanity/client/stega";
import type { HomeIntroMedia as HomeIntroMediaValue } from "@/lib/sanity/fallback-data";
import { hasImageAsset, introVideoSources } from "@/lib/sanity/media";
import { Media } from "@/components/media/Media";
import { HomeIntroVideo } from "./HomeIntroVideo";

type HomeIntroMediaProps = {
  media?: HomeIntroMediaValue | null;
};

/**
 * Média d'intro : calque plein écran dont seul le cadre central est visible au départ.
 * Le masque (`.home-intro-media`) s'ouvre à l'entrée, puis jusqu'aux bords au scroll.
 * L'image est donc servie en pleine largeur (`sizes="100vw"`).
 */
export function HomeIntroMedia({ media }: HomeIntroMediaProps) {
  const sources = introVideoSources(media);
  const stillImage = media?.kind === "image" ? media.image : media?.poster;
  const hasStill = hasImageAsset(stillImage);
  const alt = media?.alt ? stegaClean(media.alt) : "";

  const still = (
    <Media
      item={hasStill ? stillImage : null}
      // Sous la vidéo, l'image est décorative : la vidéo porte le nom accessible.
      alt={sources.length ? "" : alt}
      fill
      priority
      sizes="100vw"
      placeholderLabel="Intro media"
    />
  );

  return (
    <div
      data-home-section="intro-media"
      data-lcp="true"
      className="home-intro-media bg-ink/5"
    >
      {sources.length ? (
        <HomeIntroVideo
          sources={sources}
          label={alt || "Intro video"}
          hasPoster={hasStill}
        >
          {still}
        </HomeIntroVideo>
      ) : (
        still
      )}
    </div>
  );
}
