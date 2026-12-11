import { Fragment, type CSSProperties } from "react";
import { stegaClean } from "@sanity/client/stega";
import { cn } from "@/lib/utils";

type IntroTitleProps = {
  title: string;
  className?: string;
};

type CharStyle = CSSProperties & { "--intro-char-index": number };

/**
 * Titre d'ouverture partagé par la Home et About.
 * Les lettres entrent au centre de l'écran, puis le titre monte à sa place
 * (animations CSS `.intro-title` / `.intro-char` dans globals.css).
 *
 * Le découpage se fait sur le texte nettoyé : en preview, Sanity ajoute des caractères
 * invisibles (Stega) qui ne doivent pas être éclatés lettre par lettre. Le texte complet
 * reste dans un nœud invisible pour le clic-pour-éditer.
 */
export function IntroTitle({ title, className }: IntroTitleProps) {
  const cleanTitle = stegaClean(title);
  const chars = Array.from(cleanTitle);
  const breakAfter = chars.indexOf(" ");

  return (
    <h1
      aria-label={cleanTitle}
      className={cn(
        "intro-title relative m-0 max-w-full font-display leading-[1.2] font-bold text-ink uppercase",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden opacity-0"
      >
        {title}
      </span>
      <span
        aria-hidden="true"
        className="flex w-full flex-wrap justify-center text-center"
      >
        {chars.map((char, index) => {
          const style: CharStyle = { "--intro-char-index": index };

          return (
            <Fragment key={`${char}-${index}`}>
              <span className="inline-block overflow-hidden">
                <span data-char className="intro-char" style={style}>
                  {char === " " ? "\u00a0" : char}
                </span>
              </span>
              {index === breakAfter ? (
                // Mobile : deux lignes centrées, coupées après le premier mot.
                <span className="h-0 w-full min-w-full shrink-0 basis-full sm:hidden" />
              ) : null}
            </Fragment>
          );
        })}
      </span>
    </h1>
  );
}
