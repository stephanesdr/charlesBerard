"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { MediaVideo } from "@/components/media/MediaVideo";
import type { ResolvedVideoSource } from "@/lib/sanity/media";

const REVEAL_ANIMATION = "intro-media-reveal";
const MEDIA_SELECTOR = "[data-home-section='intro-media']";

function subscribeToReveal(onStoreChange: () => void) {
  document.addEventListener("animationstart", onStoreChange);
  document.addEventListener("animationcancel", onStoreChange);
  return () => {
    document.removeEventListener("animationstart", onStoreChange);
    document.removeEventListener("animationcancel", onStoreChange);
  };
}

/**
 * Vrai dès que l'ouverture CSS du média a commencé, ou qu'il n'y en a pas
 * (mouvement réduit, intro interrompue).
 */
function getRevealSnapshot(): boolean {
  const media = document.querySelector(MEDIA_SELECTOR);
  if (!media) return true;

  const reveal = media
    .getAnimations()
    .find(
      (animation) =>
        animation instanceof CSSAnimation &&
        animation.animationName === REVEAL_ANIMATION,
    );
  if (!reveal) return true;

  const delay = reveal.effect?.getComputedTiming().delay ?? 0;
  return Number(reveal.currentTime ?? 0) >= delay;
}

type HomeIntroVideoProps = {
  sources: ResolvedVideoSource[];
  label: string;
  /** Sans poster, les métadonnées sont préchargées pour afficher la première image. */
  hasPoster: boolean;
  children?: ReactNode;
};

/**
 * Vidéo d'intro : boucle muette qui ne démarre qu'une fois le média apparu,
 * pour ne pas concurrencer le premier affichage.
 */
export function HomeIntroVideo({
  sources,
  label,
  hasPoster,
  children,
}: HomeIntroVideoProps) {
  const revealed = useSyncExternalStore(
    subscribeToReveal,
    getRevealSnapshot,
    () => false,
  );

  return (
    <MediaVideo
      mode="ambient"
      sources={sources}
      label={label}
      autoPlay={revealed}
      preload={hasPoster ? "none" : "metadata"}
      playLabel="Play intro video"
      pauseLabel="Pause intro video"
    >
      {children}
    </MediaVideo>
  );
}
