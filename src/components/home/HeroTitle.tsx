"use client";

import { Fragment, useRef } from "react";
import { stegaClean } from "@sanity/client/stega";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { cn } from "@/lib/utils";

gsap.registerPlugin(useGSAP);

type HeroTitleProps = {
  title: string;
};

export function HeroTitle({ title }: HeroTitleProps) {
  const rootRef = useRef<HTMLElement>(null);
  const cleanTitle = stegaClean(title);
  const chars = Array.from(cleanTitle);
  const breakAfter = chars.indexOf(" ");

  useGSAP(
    () => {
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const nodes = rootRef.current?.querySelectorAll("[data-char]");
      if (!nodes?.length || reduced) return;

      gsap.fromTo(
        nodes,
        { yPercent: 110, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.8,
          ease: "power3.out",
          stagger: 0.03,
        },
      );
    },
    { scope: rootRef, dependencies: [cleanTitle] },
  );

  return (
    <section
      ref={rootRef}
      data-home-section="hero"
      className="container absolute inset-x-0 top-[10dvh] z-20 lg:top-[10dvh]"
    >
      <h1
        aria-label={cleanTitle}
        className={cn(
          "relative font-display m-0 max-w-full uppercase text-ink",
          "leading-[1.2] font-bold",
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
          className="flex flex-wrap justify-center text-center sm:justify-start sm:text-left"
        >
          {chars.map((char, index) => (
            <Fragment key={`${char}-${index}`}>
              <span className="inline-block overflow-hidden">
                <span data-char className="inline-block">
                  {char === " " ? "\u00a0" : char}
                </span>
              </span>
              {index === breakAfter ? (
                <span className="h-0 w-full min-w-full shrink-0 basis-full sm:hidden" />
              ) : null}
            </Fragment>
          ))}
        </span>
      </h1>
    </section>
  );
}
