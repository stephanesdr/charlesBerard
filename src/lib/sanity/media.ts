import type {
  HomeIntroMedia,
  MediaItem,
  Project,
  SanityImage,
  SanityVideo,
} from "./fallback-data";

/**
 * Normalisation des médias Sanity (images historiques + vidéos `projectVideo`).
 * Module pur : pas d'import Next ni client Sanity, pour rester testable hors app.
 */

export const PROJECT_VIDEO_TYPE = "projectVideo";

export type ResolvedVideoSource = {
  url: string;
  /** Type MIME passé à `<source type>` ; absent si Sanity ne l'a pas fourni. */
  type?: string;
};

export type ImageWithAsset = SanityImage & {
  asset: { _ref: string; _type: "reference" };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function optionalString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

export function hasImageAsset(
  image: SanityImage | null | undefined,
): image is ImageWithAsset {
  return typeof image?.asset?._ref === "string" && image.asset._ref.length > 0;
}

export function isVideoItem(
  item: MediaItem | null | undefined,
): item is SanityVideo {
  return item?._type === PROJECT_VIDEO_TYPE;
}

/** Garde les sources lisibles, sans doublon, dans l'ordre fourni (WebM puis MP4). */
export function resolveVideoSources(sources: unknown): ResolvedVideoSource[] {
  if (!Array.isArray(sources)) return [];

  const seen = new Set<string>();
  const resolved: ResolvedVideoSource[] = [];

  for (const source of sources) {
    if (!isRecord(source)) continue;
    const url = optionalString(source.url);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const type = optionalString(source.mimeType);
    resolved.push(type ? { url, type } : { url });
  }

  return resolved;
}

/** Image Sanity utilisable ; les anciens éléments sans `_type` restent des images. */
export function normalizeImage(raw: unknown): SanityImage | null {
  if (!isRecord(raw)) return null;
  const asset = raw.asset;
  if (!isRecord(asset) || typeof asset._ref !== "string" || !asset._ref) {
    return null;
  }

  const hotspot = isRecord(raw.hotspot) ? raw.hotspot : null;
  const crop = isRecord(raw.crop) ? raw.crop : null;
  const numberOrUndefined = (value: unknown) =>
    typeof value === "number" && Number.isFinite(value) ? value : undefined;

  return {
    _type: "image",
    ...(typeof raw._key === "string" ? { _key: raw._key } : {}),
    asset: { _ref: asset._ref, _type: "reference" },
    alt: optionalString(raw.alt),
    lqip: optionalString(raw.lqip),
    hotspot: hotspot
      ? { x: numberOrUndefined(hotspot.x), y: numberOrUndefined(hotspot.y) }
      : null,
    crop: crop
      ? {
          top: numberOrUndefined(crop.top),
          bottom: numberOrUndefined(crop.bottom),
          left: numberOrUndefined(crop.left),
          right: numberOrUndefined(crop.right),
        }
      : null,
  };
}

/**
 * Élément d'un tableau mixte image / vidéo.
 * Une vidéo sans fichier garde son poster ; sans fichier ni poster, l'élément est écarté
 * et l'emplacement retombe sur le placeholder.
 */
export function normalizeMediaItem(raw: unknown): MediaItem | null {
  if (!isRecord(raw)) return null;

  if (raw._type === PROJECT_VIDEO_TYPE) {
    const sources = resolveVideoSources(raw.sources);
    const poster = normalizeImage(raw.poster);
    if (!sources.length && !poster) return null;

    return {
      _type: PROJECT_VIDEO_TYPE,
      ...(typeof raw._key === "string" ? { _key: raw._key } : {}),
      sources: sources.map(({ url, type }) => ({ url, mimeType: type ?? null })),
      poster,
      alt: optionalString(raw.alt),
    };
  }

  return normalizeImage(raw);
}

export function normalizeMediaList(raw: unknown): MediaItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => normalizeMediaItem(item))
    .filter((item): item is MediaItem => item !== null);
}

/** Poster d'une vidéo : le sien, sinon l'image de repli (ex. `coverImage`). */
export function videoPoster(
  video: SanityVideo,
  fallback?: SanityImage | null,
): ImageWithAsset | null {
  if (hasImageAsset(video.poster)) return video.poster;
  if (hasImageAsset(fallback)) return fallback;
  return null;
}

/**
 * Couverture d'un projet : la vidéo si elle existe (avec `coverImage` comme poster
 * de repli), sinon l'image.
 */
export function projectCoverMedia(
  project: Pick<Project, "coverImage" | "coverVideo">,
): MediaItem | null {
  const image = hasImageAsset(project.coverImage) ? project.coverImage : null;
  const video = project.coverVideo;
  if (!video) return image;

  return hasImageAsset(video.poster) ? video : { ...video, poster: image };
}

/** Sources de la vidéo d'intro (un seul fichier uploadé, MP4 ou WebM). */
export function introVideoSources(
  media: HomeIntroMedia | null | undefined,
): ResolvedVideoSource[] {
  if (media?.kind !== "video") return [];
  return resolveVideoSources([
    { url: media.videoUrl, mimeType: media.videoMimeType },
  ]);
}

/**
 * Dimensions intrinsèques, lues dans la référence d'asset
 * (`image-<id>-<largeur>x<hauteur>-<ext>`) et corrigées du recadrage.
 * Sert à réserver la place de l'image avant son chargement.
 */
export function imageDimensions(
  image: SanityImage | null | undefined,
): { width: number; height: number } | null {
  const ref = image?.asset?._ref;
  if (!ref) return null;

  const match = /-(\d+)x(\d+)-[a-z0-9]+$/i.exec(ref);
  if (!match) return null;

  const sourceWidth = Number(match[1]);
  const sourceHeight = Number(match[2]);
  if (!sourceWidth || !sourceHeight) return null;

  const crop = image?.crop;
  const horizontal = 1 - (crop?.left ?? 0) - (crop?.right ?? 0);
  const vertical = 1 - (crop?.top ?? 0) - (crop?.bottom ?? 0);
  const width = Math.round(sourceWidth * (horizontal > 0 ? horizontal : 1));
  const height = Math.round(sourceHeight * (vertical > 0 ? vertical : 1));

  return width > 0 && height > 0 ? { width, height } : null;
}

/** Point focal défini dans le Studio, appliqué aux cadres en `object-fit: cover`. */
export function imageObjectPosition(
  image: SanityImage | null | undefined,
): string | undefined {
  const x = image?.hotspot?.x;
  const y = image?.hotspot?.y;
  if (typeof x !== "number" || typeof y !== "number") return undefined;

  const clamp = (value: number) => Math.min(1, Math.max(0, value));
  const percent = (value: number) => `${Number((clamp(value) * 100).toFixed(2))}%`;
  return `${percent(x)} ${percent(y)}`;
}
