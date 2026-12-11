import { defineField, defineType } from "sanity";
import { PlayIcon } from "@sanity/icons";

/** Extension lue dans la référence d'asset fichier : `file-<hash>-<ext>`. */
function assetExtension(value: unknown): string | null {
  if (typeof value !== "object" || value === null || !("asset" in value)) {
    return null;
  }
  const asset = value.asset;
  if (typeof asset !== "object" || asset === null || !("_ref" in asset)) {
    return null;
  }
  const ref = asset._ref;
  if (typeof ref !== "string") return null;
  return ref.split("-").pop()?.toLowerCase() ?? null;
}

/**
 * Vidéo uploadée pour les médias de projet (cover, rangées home, galerie).
 * Sanity stocke le fichier tel quel, sans le convertir : le MP4 doit donc être
 * lisible partout, le WebM n'est qu'une variante plus légère.
 */
export const projectVideo = defineType({
  name: "projectVideo",
  title: "Vidéo",
  type: "object",
  icon: PlayIcon,
  fields: [
    defineField({
      name: "video",
      title: "Fichier MP4",
      type: "file",
      options: { accept: "video/mp4" },
      description:
        "MP4 encodé en H.264 : le seul format lu par tous les navigateurs, Safari et iPhone inclus. Le fichier est diffusé tel quel, sans conversion : compressez-le avant l’upload (1080p, quelques Mo).",
      validation: (rule) =>
        rule.custom((value) => {
          const extension = assetExtension(value);
          if (!extension) return "Ajoutez un fichier MP4.";
          return extension === "mp4" || extension === "m4v"
            ? true
            : "Ce fichier n’est pas un MP4. Utilisez le champ WebM pour une variante, et gardez un MP4 ici.";
        }),
    }),
    defineField({
      name: "videoWebm",
      title: "Variante WebM (optionnelle)",
      type: "file",
      options: { accept: "video/webm" },
      description:
        "Version plus légère proposée d’abord aux navigateurs qui la lisent. Le MP4 reste utilisé par les autres.",
      validation: (rule) =>
        rule.custom((value) => {
          const extension = assetExtension(value);
          if (!extension) return true;
          return extension === "webm" ? true : "Ce fichier n’est pas un WebM.";
        }),
    }),
    defineField({
      name: "poster",
      title: "Poster",
      type: "image",
      options: { hotspot: true },
      description:
        "Image affichée avant la lecture, et à la place de la vidéo si elle ne peut pas être lue.",
      validation: (rule) =>
        rule.custom((value) =>
          value?.asset
            ? true
            : "Sans poster, l’emplacement reste vide tant que la vidéo n’est pas lancée.",
        ).warning(),
    }),
    defineField({
      name: "alt",
      title: "Description",
      type: "string",
      description:
        "Décrit la vidéo pour les lecteurs d’écran. Sert aussi de texte alternatif au poster.",
    }),
  ],
  preview: {
    select: { alt: "alt", poster: "poster" },
    prepare({ alt, poster }) {
      return {
        title: alt || "Vidéo",
        subtitle: "Vidéo",
        media: poster?.asset ? poster : PlayIcon,
      };
    },
  },
});
