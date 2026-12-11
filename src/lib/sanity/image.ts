import { createImageUrlBuilder } from "@sanity/image-url";
import type { SanityImageSource } from "@sanity/image-url";
import { client } from "./client";

const builder = createImageUrlBuilder(client);

export function urlFor(source: SanityImageSource) {
  return builder.image(source);
}

/**
 * URL de base pour `next/image` : recadrage Studio appliqué, sans largeur.
 * Le loader (`image-loader.ts`) ajoute la largeur de chaque candidat du `srcset`.
 */
export function imageSrc(source: SanityImageSource): string {
  return urlFor(source).url();
}

export function imageSrcSet(
  source: SanityImageSource,
  widths = [400, 800, 1200, 1600, 2000],
) {
  return widths
    .map((w) => `${urlFor(source).width(w).auto("format").url()} ${w}w`)
    .join(", ");
}
