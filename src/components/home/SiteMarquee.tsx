import { stegaClean } from "@sanity/client/stega";

type SiteMarqueeProps = {
  text: string;
};

/**
 * Bandeau défilant fixe, au premier plan de la page (sous la navigation et la
 * visionneuse). Il se mélange en « difference » avec ce qu'il traverse.
 * Masqué pendant la scène d'intro, il apparaît quand elle se libère
 * (`.site-marquee` dans globals.css) ; aucun JavaScript ici.
 */
export function SiteMarquee({ text }: SiteMarqueeProps) {
  // Texte nettoyé : répété tel quel, il casserait les marqueurs Stega de la preview.
  const chunk = `${stegaClean(text)} — `;
  const loop = Array.from({ length: 8 }, () => chunk).join("");

  return (
    <div
      data-home-section="marquee"
      className="site-marquee pointer-events-none fixed inset-x-0 bottom-0 z-[900] h-(--marquee-height) overflow-hidden"
      aria-hidden="true"
    >
      <p className="site-marquee-track m-0 flex h-full items-center whitespace-nowrap font-tag font-bold tracking-[0.6px]">
        <span>{loop}</span>
        <span>{loop}</span>
      </p>
    </div>
  );
}
