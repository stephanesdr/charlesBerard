"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type HomeIntroProps = {
  children: ReactNode;
};

/**
 * Scène d'ouverture de la Home.
 *
 * - L'entrée (titre au centre, montée, ouverture du média) est en CSS.
 * - Ici, le scroll pilote `--intro-progress` (0 → 1) : le masque du média s'ouvre du
 *   cadre centré jusqu'aux bords du viewport pendant que l'écran reste sticky.
 * - À 1, la section se libère : le scroll normal reprend et le bandeau apparaît
 *   (`data-intro-released`, lu par le CSS du bandeau).
 *
 * Le défilement reste natif : rien n'est verrouillé, le retour arrière referme le masque.
 */
export function HomeIntro({ children }: HomeIntroProps) {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;

      const media = gsap.matchMedia();

      // En mouvement réduit, la scène reste à son état final dans le flux (CSS).
      media.add("(prefers-reduced-motion: no-preference)", () => {
        // Scroll pendant l'entrée, ou position restaurée : on saute à l'état final de l'entrée.
        const settle = () => section.setAttribute("data-intro-settled", "");

        const sync = (trigger: ScrollTrigger) => {
          section.toggleAttribute(
            "data-intro-released",
            trigger.progress >= 0.999,
          );
          if (trigger.progress > 0.01) settle();
        };

        // En navigation interne, Next a déjà remis le scroll à zéro à ce stade :
        // l'entrée se joue normalement.
        if (window.scrollY > 4) settle();

        gsap.to(section, {
          "--intro-progress": 1,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: sync,
            onRefresh: sync,
          },
        });

        return () => {
          section.removeAttribute("data-intro-released");
          section.removeAttribute("data-intro-settled");
        };
      });
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} data-home-intro className="home-intro">
      <div className="home-intro-stage">{children}</div>
    </section>
  );
}
