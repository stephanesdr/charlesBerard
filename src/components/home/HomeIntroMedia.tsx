"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Pause, Play } from "lucide-react";
import type { HomeIntroMedia as HomeIntroMediaValue } from "@/lib/sanity/fallback-data";
import { urlFor } from "@/lib/sanity/image";
import { Media } from "@/components/media/Media";

type HomeIntroMediaProps = {
  media?: HomeIntroMediaValue | null;
};

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(onStoreChange: () => void) {
  const mediaQuery = window.matchMedia(reducedMotionQuery);
  mediaQuery.addEventListener("change", onStoreChange);
  return () => mediaQuery.removeEventListener("change", onStoreChange);
}

function getReducedMotionSnapshot() {
  return window.matchMedia(reducedMotionQuery).matches;
}

export function HomeIntroMedia({ media }: HomeIntroMediaProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const prefersReducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    () => true,
  );
  const videoUrl = media?.kind === "video" ? media.videoUrl : null;

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoUrl) return;

    if (prefersReducedMotion) {
      video.pause();
      return;
    }

    void video.play().catch(() => setIsPlaying(false));
  }, [prefersReducedMotion, videoUrl]);

  const togglePlayback = async () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      await video.play().catch(() => setIsPlaying(false));
      return;
    }

    video.pause();
  };

  const poster = media?.poster?.asset?._ref
    ? urlFor(media.poster).width(1920).auto("format").url()
    : undefined;

  return (
    <section
      data-home-section="intro-media"
      className="absolute inset-x-0 z-30 top-[33dvh] lg:top-[40dvh]"
    >
      <div className="group relative mx-auto h-[66.666dvh] w-full max-w-[calc(66.666dvh*3/4)] overflow-hidden bg-ink/5 sm:aspect-video sm:h-auto sm:w-4/5 sm:max-w-none lg:w-2/3">
        {videoUrl ? (
          <>
            <video
              ref={videoRef}
              src={videoUrl}
              poster={poster}
              muted
              loop
              playsInline
              autoPlay={!prefersReducedMotion}
              preload="metadata"
              aria-label={media?.alt || "Intro video"}
              className="h-full w-full object-cover"
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
            />
            <button
              type="button"
              onClick={() => void togglePlayback()}
              aria-label={isPlaying ? "Pause intro video" : "Play intro video"}
              aria-pressed={isPlaying}
              className="absolute right-4 bottom-4 grid size-12 place-items-center rounded-full bg-surface/90 text-ink opacity-100 shadow-sm backdrop-blur-sm transition-[transform,opacity,background-color] duration-300 ease-out hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none can-hover:motion-safe:translate-x-3 can-hover:motion-safe:opacity-0 can-hover:motion-safe:group-hover:translate-x-0 can-hover:motion-safe:group-hover:opacity-100 can-hover:motion-safe:focus-visible:translate-x-0 can-hover:motion-safe:focus-visible:opacity-100 can-hover:motion-reduce:opacity-0 can-hover:motion-reduce:group-hover:opacity-100 can-hover:motion-reduce:focus-visible:opacity-100"
            >
              {isPlaying ? (
                <Pause aria-hidden="true" className="size-5" />
              ) : (
                <Play aria-hidden="true" className="size-5 translate-x-px" />
              )}
            </button>
          </>
        ) : (
          <Media
            image={media?.kind === "image" ? media.image : media?.poster}
            alt={media?.alt ?? ""}
            fill
            priority
            sizes="(max-width: 600px) 100vw, (max-width: 1100px) 80vw, 68rem"
            placeholderLabel="Intro media"
          />
        )}
      </div>
    </section>
  );
}
