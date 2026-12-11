"use client";

import dynamic from "next/dynamic";
import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import type { LightboxSlide } from "./LightboxDialog";

// La visionneuse (JS + CSS) n'est téléchargée qu'à la première ouverture.
const LightboxDialog = dynamic(() => import("./LightboxDialog"), {
  ssr: false,
});

type OpenLightbox = (index: number) => void;

const LightboxContext = createContext<OpenLightbox | null>(null);

type LightboxProviderProps = {
  slides: LightboxSlide[];
  children: ReactNode;
};

export function LightboxProvider({ slides, children }: LightboxProviderProps) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  // Reste monté après la première ouverture pour garder l'animation de fermeture.
  const [loaded, setLoaded] = useState(false);

  const openAt = useCallback<OpenLightbox>((nextIndex) => {
    setIndex(nextIndex);
    setLoaded(true);
    setOpen(true);
  }, []);

  const close = useCallback(() => setOpen(false), []);

  return (
    <LightboxContext.Provider value={openAt}>
      {children}
      {loaded ? (
        <LightboxDialog
          open={open}
          index={index}
          slides={slides}
          onClose={close}
        />
      ) : null}
    </LightboxContext.Provider>
  );
}

type LightboxButtonProps = {
  /** Position de l'image dans les slides du provider. */
  index: number;
  label: string;
  className?: string;
  children: ReactNode;
};

export function LightboxButton({
  index,
  label,
  className,
  children,
}: LightboxButtonProps) {
  const openAt = useContext(LightboxContext);

  return (
    <button
      type="button"
      className={cn(
        "relative block w-full cursor-zoom-in border-0 bg-transparent p-0",
        className,
      )}
      onClick={() => openAt?.(index)}
      aria-label={label}
    >
      {children}
    </button>
  );
}
