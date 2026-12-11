"use client";

import type { ImageLoaderProps } from "next/image";

const SANITY_CDN = "https://cdn.sanity.io/";

/**
 * Loader `next/image` global (voir `next.config.ts`).
 * Chaque largeur du `srcset` est demandée directement au CDN Sanity, qui redimensionne
 * et choisit le format (AVIF/WebP) : pas de second passage par l'optimiseur Next.
 * `fit=max` empêche l'agrandissement au-delà de l'original.
 */
export default function sanityImageLoader({
  src,
  width,
  quality,
}: ImageLoaderProps): string {
  if (!src.startsWith(SANITY_CDN)) return src;

  const url = new URL(src);
  url.searchParams.set("auto", "format");
  url.searchParams.set("fit", "max");
  url.searchParams.set("w", String(width));
  url.searchParams.set("q", String(quality ?? 75));
  return url.toString();
}
