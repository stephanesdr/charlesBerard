"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type SiteFooterProps = {
  /** Footer partagé (accroche + coordonnées) : Home et About. */
  contact: ReactNode;
  /** Footer des autres pages (texte + liens des paramètres du site). */
  fallback: ReactNode;
};

/**
 * Choisit le footer selon la route. Les deux sont rendus côté serveur par le layout ;
 * ce composant ne fait que l'aiguillage.
 */
export function SiteFooter({ contact, fallback }: SiteFooterProps) {
  const pathname = usePathname();

  if (pathname === "/") {
    // La Home garde le bandeau fixe en bas d'écran : on lui laisse sa hauteur
    // pour qu'il ne recouvre pas les coordonnées en fin de page.
    return <div className="pb-(--marquee-height)">{contact}</div>;
  }

  if (pathname === "/about") return contact;

  return fallback;
}
