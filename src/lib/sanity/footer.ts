import { stegaClean } from "@sanity/client/stega";
import type { SiteFooterFields } from "./fallback-data";

export type SiteFooterContent = {
  tagline: string | null;
  phone: string | null;
  email: string | null;
};

/**
 * Le texte Sanity peut porter des caractères Stega invisibles en preview.
 * On teste le contenu nettoyé, mais on renvoie la valeur d'origine pour garder
 * le clic-pour-éditer.
 */
function filled(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  return stegaClean(value).trim().length > 0 ? value : null;
}

function toContent(
  fields: SiteFooterFields | null | undefined,
): SiteFooterContent | null {
  const content: SiteFooterContent = {
    tagline: filled(fields?.tagline),
    phone: filled(fields?.phone),
    email: filled(fields?.email),
  };
  return content.tagline || content.phone || content.email ? content : null;
}

/**
 * Footer partagé Home + About.
 * Priorité : « Paramètres du site → Footer », puis le footer historique de la page
 * About, puis les valeurs par défaut. Le premier bloc renseigné est repris tel quel :
 * un champ laissé vide dans le footer partagé n'est pas complété par l'ancien.
 */
export function resolveSiteFooter(
  shared: SiteFooterFields | null | undefined,
  about: SiteFooterFields | null | undefined,
  defaults: SiteFooterFields,
): SiteFooterContent {
  return (
    toContent(shared) ??
    toContent(about) ??
    toContent(defaults) ?? { tagline: null, phone: null, email: null }
  );
}

/** Lien `tel:` : chiffres et `+` uniquement. Vide si le numéro n'en contient pas. */
export function phoneHref(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = stegaClean(phone).replace(/[^\d+]/g, "");
  return digits ? `tel:${digits}` : null;
}

export function emailHref(email: string | null | undefined): string | null {
  if (!email) return null;
  const address = stegaClean(email).trim();
  return address ? `mailto:${address}` : null;
}
