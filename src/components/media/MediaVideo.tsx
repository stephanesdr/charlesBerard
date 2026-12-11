"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ResolvedVideoSource } from "@/lib/sanity/media";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(onStoreChange: () => void) {
  const mediaQuery = window.matchMedia(reducedMotionQuery);
  mediaQuery.addEventListener("change", onStoreChange);
  return () => mediaQuery.removeEventListener("change", onStoreChange);
}

function getReducedMotionSnapshot() {
  return window.matchMedia(reducedMotionQuery).matches;
}

/** Économiseur de données activé : pas de lecture automatique. */
function prefersReducedData(): boolean {
  if (!("connection" in navigator)) return false;
  const connection: unknown = navigator.connection;
  return (
    typeof connection === "object" &&
    connection !== null &&
    "saveData" in connection &&
    connection.saveData === true
  );
}

type MediaVideoProps = {
  sources: ResolvedVideoSource[];
  /** Nom accessible de la vidéo. */
  label: string;
  /**
   * `ambient` : boucle muette, lancée par `autoPlay`, avec bouton lecture/pause.
   * `onDemand` : rien n'est téléchargé avant le clic, puis contrôles natifs.
   */
  mode?: "ambient" | "onDemand";
  /** Mode `ambient` : lance la lecture quand la vidéo est à l'écran. */
  autoPlay?: boolean;
  /** `metadata` quand aucun poster ne peut tenir lieu d'aperçu. */
  preload?: "none" | "metadata";
  playLabel?: string;
  pauseLabel?: string;
  className?: string;
  /** Poster ou placeholder rendu côté serveur, visible sous la vidéo. */
  children?: ReactNode;
};

/**
 * Lecteur partagé par le média d'intro et les médias de projet.
 * La vidéo est posée sur son poster : tant qu'elle n'a pas d'image, ou si la lecture
 * échoue, le poster reste affiché.
 */
export function MediaVideo({
  sources,
  label,
  mode = "onDemand",
  autoPlay = false,
  preload = "none",
  playLabel,
  pauseLabel,
  className,
  children,
}: MediaVideoProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const pausedByUser = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [inView, setInView] = useState(false);
  const prefersReducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    () => true,
  );

  const ambient = mode === "ambient";
  const playable = sources.length > 0 && !failed;
  const shouldAutoPlay =
    ambient && playable && autoPlay && inView && !prefersReducedMotion;

  const play = async () => {
    const video = videoRef.current;
    if (!video) return;

    try {
      await video.play();
    } catch (error) {
      // Aucune source lisible : on retombe sur le poster.
      // Les autres rejets (pause pendant le chargement, autoplay refusé) laissent le bouton.
      if (error instanceof DOMException && error.name === "NotSupportedError") {
        setFailed(true);
      }
    }
  };

  // Une boucle d'ambiance ne tourne que lorsqu'elle est à l'écran.
  useEffect(() => {
    const root = rootRef.current;
    if (!ambient || !root) return;

    const observer = new IntersectionObserver(
      ([entry]) => setInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.1 },
    );
    observer.observe(root);
    return () => observer.disconnect();
  }, [ambient]);

  useEffect(() => {
    const video = videoRef.current;
    if (!ambient || !video) return;

    if (!shouldAutoPlay) {
      video.pause();
      return;
    }

    if (pausedByUser.current || prefersReducedData()) return;

    video.play().catch((error: unknown) => {
      if (error instanceof DOMException && error.name === "NotSupportedError") {
        setFailed(true);
      }
    });
  }, [ambient, shouldAutoPlay]);

  const toggle = () => {
    const video = videoRef.current;
    if (!video) return;

    if (!video.paused) {
      pausedByUser.current = true;
      video.pause();
      return;
    }

    pausedByUser.current = false;
    setStarted(true);
    void play();
    // Le bouton plein cadre disparaît : le focus passe aux contrôles natifs.
    if (!ambient) video.focus({ preventScroll: true });
  };

  const lastSource = sources.length - 1;

  return (
    <div
      ref={rootRef}
      data-media-video={mode}
      data-media-state={failed ? "failed" : isPlaying ? "playing" : "paused"}
      className={cn("group/media absolute inset-0 overflow-hidden", className)}
    >
      {children}

      {playable ? (
        <>
          <video
            ref={videoRef}
            muted={ambient}
            loop={ambient}
            playsInline
            controls={!ambient && started}
            preload={preload}
            tabIndex={!ambient && started ? 0 : -1}
            aria-label={label}
            className="absolute inset-0 h-full w-full object-cover"
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => setIsPlaying(false)}
          >
            {sources.map((source, index) => (
              <source
                key={source.url}
                src={source.url}
                type={source.type}
                onError={
                  index === lastSource ? () => setFailed(true) : undefined
                }
              />
            ))}
          </video>

          {ambient ? (
            <button
              type="button"
              data-media-toggle
              onClick={toggle}
              aria-label={
                isPlaying
                  ? (pauseLabel ?? "Pause video")
                  : (playLabel ?? "Play video")
              }
              aria-pressed={isPlaying}
              className={cn(
                "absolute right-4 bottom-4 grid size-12 place-items-center rounded-full bg-surface/90 text-ink shadow-sm backdrop-blur-sm",
                "transition-[transform,opacity,background-color] duration-300 ease-out motion-reduce:transition-none",
                "hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                // En lecture, le bouton s'efface sur les écrans avec survol ; en pause il reste visible.
                isPlaying &&
                  "can-hover:opacity-0 can-hover:group-hover/media:opacity-100 can-hover:focus-visible:opacity-100 can-hover:motion-safe:translate-x-3 can-hover:motion-safe:group-hover/media:translate-x-0 can-hover:motion-safe:focus-visible:translate-x-0",
              )}
            >
              {isPlaying ? (
                <Pause aria-hidden="true" className="size-5" />
              ) : (
                <Play aria-hidden="true" className="size-5 translate-x-px" />
              )}
            </button>
          ) : !started ? (
            <button
              type="button"
              onClick={toggle}
              aria-label={playLabel ?? `Play video: ${label}`}
              className="group/play absolute inset-0 grid cursor-pointer place-items-center border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ink"
            >
              <span className="grid size-14 place-items-center rounded-full bg-surface/90 text-ink shadow-sm backdrop-blur-sm transition-transform duration-300 ease-out group-hover/play:scale-110 motion-reduce:transition-none">
                <Play aria-hidden="true" className="size-6 translate-x-px" />
              </span>
            </button>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
