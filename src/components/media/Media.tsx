import Image from "next/image";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { imageSrc, urlFor } from "@/lib/sanity/image";
import {
  hasImageAsset,
  imageDimensions,
  imageObjectPosition,
  isVideoItem,
  resolveVideoSources,
  videoPoster,
  type ImageWithAsset,
} from "@/lib/sanity/media";
import type { MediaItem, SanityImage } from "@/lib/sanity/fallback-data";
import { LightboxButton, LightboxProvider } from "./Lightbox";
import type { LightboxSlide } from "./LightboxDialog";
import { MediaVideo } from "./MediaVideo";

const DEFAULT_SIZES = "(max-width: 600px) 100vw, 66vw";
const LIGHTBOX_WIDTHS = [640, 1080, 1600, 2400];

type MediaProps = {
  /** Image ou vidéo Sanity. Absent ou inutilisable : placeholder. */
  item?: MediaItem | null;
  alt?: string;
  /** Largeur occupée à l'écran : pilote le candidat du `srcset` réellement téléchargé. */
  sizes?: string;
  /** Remplit le cadre parent (position non statique, ratio fixé par le parent). */
  fill?: boolean;
  /** Ratio réservé hors `fill`, ex. `2 / 3`. Par défaut : celui du média. */
  ratio?: string;
  /**
   * À réserver à la première grande image de la page (LCP) : chargée tout de suite,
   * en priorité haute. Toutes les autres sont différées.
   */
  priority?: boolean;
  /** Images : ouvre la visionneuse plein écran. */
  lightbox?: boolean;
  /** Vidéos : lecteur à la demande, ou poster seul (ex. dans un lien). */
  video?: "player" | "poster";
  /** Image utilisée quand une vidéo n'a pas de poster (ex. `coverImage`). */
  posterFallback?: SanityImage | null;
  placeholderLabel?: string;
  className?: string;
};

function Placeholder({
  label,
  className,
  fill,
}: {
  label: string;
  className?: string;
  fill?: boolean;
}) {
  return (
    <div
      role="img"
      aria-label={`Image placeholder — ${label}`}
      className={cn(
        "flex items-center justify-center",
        "bg-gradient-to-br from-ink/10 via-violet-10 to-accent-green/20",
        "font-tag font-bold uppercase tracking-[0.6px] text-ink/40",
        fill ? "absolute inset-0 h-full w-full" : "aspect-[4/3] w-full",
        className,
      )}
    >
      {label}
    </div>
  );
}

function ratioStyle(ratio: string | undefined): CSSProperties | undefined {
  return ratio ? { aspectRatio: ratio.replace("/", " / ") } : undefined;
}

type MediaImageProps = {
  image: ImageWithAsset;
  alt: string;
  sizes: string;
  fill?: boolean;
  ratio?: string;
  priority?: boolean;
  className?: string;
};

function MediaImage({
  image,
  alt,
  sizes,
  fill = false,
  ratio,
  priority = false,
  className,
}: MediaImageProps) {
  const src = imageSrc(image);
  const objectPosition = imageObjectPosition(image);
  const blur = image.lqip
    ? { placeholder: "blur" as const, blurDataURL: image.lqip }
    : {};
  const loading = priority
    ? { loading: "eager" as const, fetchPriority: "high" as const }
    : { loading: "lazy" as const };

  if (fill) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        className={cn("object-cover", className)}
        style={objectPosition ? { objectPosition } : undefined}
        {...loading}
        {...blur}
      />
    );
  }

  // Dimensions réelles : la place est réservée avant le chargement, sans saut de mise en page.
  const dimensions = imageDimensions(image) ?? { width: 1600, height: 1200 };

  return (
    <Image
      src={src}
      alt={alt}
      width={dimensions.width}
      height={dimensions.height}
      sizes={sizes}
      className={cn("h-auto w-full object-cover", className)}
      style={{
        ...ratioStyle(ratio),
        ...(objectPosition ? { objectPosition } : {}),
      }}
      {...loading}
      {...blur}
    />
  );
}

function lightboxSlide(image: ImageWithAsset, alt: string): LightboxSlide {
  const dimensions = imageDimensions(image);
  const largest = LIGHTBOX_WIDTHS[LIGHTBOX_WIDTHS.length - 1];
  const urlAt = (width: number) =>
    urlFor(image).width(width).fit("max").auto("format").url();

  if (!dimensions) return { src: urlAt(largest), alt };

  const widths = LIGHTBOX_WIDTHS.filter((width) => width < dimensions.width);
  widths.push(Math.min(dimensions.width, largest));
  const heightAt = (width: number) =>
    Math.round((width * dimensions.height) / dimensions.width);

  return {
    src: urlAt(widths[widths.length - 1]),
    alt,
    width: widths[widths.length - 1],
    height: heightAt(widths[widths.length - 1]),
    srcSet: widths.map((width) => ({
      src: urlAt(width),
      width,
      height: heightAt(width),
    })),
  };
}

/** Ratio réservé pour une vidéo hors `fill` : celui demandé, du poster, ou 16/9. */
function videoFrameStyle(
  ratio: string | undefined,
  poster: SanityImage | null,
): CSSProperties {
  if (ratio) return { aspectRatio: ratio.replace("/", " / ") };
  const dimensions = imageDimensions(poster);
  return {
    aspectRatio: dimensions
      ? `${dimensions.width} / ${dimensions.height}`
      : "16 / 9",
  };
}

/**
 * Cadre média unique : image, vidéo ou placeholder.
 * Rendu côté serveur ; seuls le lecteur vidéo et la visionneuse sont des composants client.
 */
export function Media({
  item,
  alt,
  sizes = DEFAULT_SIZES,
  fill = false,
  ratio,
  priority = false,
  lightbox = false,
  video = "player",
  posterFallback,
  placeholderLabel = "Image",
  className,
}: MediaProps) {
  if (isVideoItem(item)) {
    const sources = resolveVideoSources(item.sources);
    const poster = videoPoster(item, posterFallback);
    const label = alt ?? item.alt ?? placeholderLabel;
    const showPlayer = video === "player" && sources.length > 0;

    const still = poster ? (
      <MediaImage
        image={poster}
        // Sous le lecteur, le poster est décoratif : la vidéo porte le nom accessible.
        alt={showPlayer ? "" : label}
        sizes={sizes}
        fill
        priority={priority}
        className={className}
      />
    ) : (
      <Placeholder label={placeholderLabel} className={className} fill />
    );

    const content = showPlayer ? (
      <MediaVideo sources={sources} label={label}>
        {still}
      </MediaVideo>
    ) : (
      still
    );

    if (fill) return content;

    return (
      <div
        className="relative w-full overflow-hidden"
        style={videoFrameStyle(ratio, poster)}
      >
        {content}
      </div>
    );
  }

  if (!hasImageAsset(item)) {
    if (fill) {
      return <Placeholder label={placeholderLabel} className={className} fill />;
    }
    return (
      <div style={ratioStyle(ratio)} className="relative w-full overflow-hidden">
        <Placeholder label={placeholderLabel} className={className} />
      </div>
    );
  }

  const resolvedAlt = alt ?? item.alt ?? placeholderLabel;
  const image = (
    <MediaImage
      image={item}
      alt={resolvedAlt}
      sizes={sizes}
      fill={fill}
      ratio={ratio}
      priority={priority}
      className={className}
    />
  );

  if (!lightbox) return image;

  return (
    <LightboxProvider slides={[lightboxSlide(item, resolvedAlt)]}>
      <LightboxButton
        index={0}
        label={`Open ${resolvedAlt} in fullscreen`}
        className={fill ? "h-full" : undefined}
      >
        {image}
      </LightboxButton>
    </LightboxProvider>
  );
}

type MediaGalleryProps = {
  items?: MediaItem[] | null;
  title?: string;
};

const GALLERY_SIZES = "(max-width: 600px) 100vw, 50vw";

/** Galerie mixte : les images ouvrent la visionneuse, les vidéos se lisent sur place. */
export function MediaGallery({ items, title }: MediaGalleryProps) {
  const fallbackLabel = title || "Gallery";
  const entries = (items ?? []).filter(
    (item) => isVideoItem(item) || hasImageAsset(item),
  );

  if (!entries.length) {
    return (
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Placeholder label={fallbackLabel} />
        <Placeholder label={fallbackLabel} />
      </div>
    );
  }

  const slides: LightboxSlide[] = [];
  const cells = entries.map((item, position) => {
    const key = item._key ?? `${item._type}-${position}`;

    if (isVideoItem(item)) {
      return (
        <Media
          key={key}
          item={item}
          sizes={GALLERY_SIZES}
          placeholderLabel={fallbackLabel}
        />
      );
    }

    if (!hasImageAsset(item)) return null;

    const alt = item.alt || fallbackLabel;
    const slideIndex = slides.push(lightboxSlide(item, alt)) - 1;

    return (
      <LightboxButton
        key={key}
        index={slideIndex}
        label={`Open ${alt} in fullscreen`}
      >
        <MediaImage image={item} alt={alt} sizes={GALLERY_SIZES} />
      </LightboxButton>
    );
  });

  return (
    <LightboxProvider slides={slides}>
      <div
        data-media-gallery
        className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2"
      >
        {cells}
      </div>
    </LightboxProvider>
  );
}
