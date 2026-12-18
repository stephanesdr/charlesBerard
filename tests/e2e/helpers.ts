import { expect, type Page } from "@playwright/test";

export type Insets = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

const INTRO = "[data-home-intro]";
const INTRO_MEDIA = "[data-home-section='intro-media']";

/**
 * Retraits du masque du média d'intro, lus dans `clip-path: inset(...)`.
 * Les navigateurs abrègent la valeur comme une marge (1 à 4 longueurs).
 */
export async function introClip(page: Page): Promise<Insets> {
  return page.locator(INTRO_MEDIA).evaluate((element) => {
    const insetLength = (token: string, axis: number) => {
      const value = Number.parseFloat(token);
      if (token.includes("%")) return (value / 100) * axis;
      return value;
    };

    const value = getComputedStyle(element).clipPath;
    const match = /^inset\(([^)]*)\)$/.exec(value);
    if (!match) throw new Error(`Unexpected clip-path: ${value}`);

    const tokens = match[1].trim().split(/\s+/);
    const [topToken, rightToken, bottomToken, leftToken] =
      tokens.length === 1
        ? [tokens[0], tokens[0], tokens[0], tokens[0]]
        : tokens.length === 2
          ? [tokens[0], tokens[1], tokens[0], tokens[1]]
          : tokens.length === 3
            ? [tokens[0], tokens[1], tokens[2], tokens[1]]
            : [tokens[0], tokens[1], tokens[2], tokens[3]];

    const { width, height } = element.getBoundingClientRect();
    return {
      top: insetLength(topToken, height),
      right: insetLength(rightToken, width),
      bottom: insetLength(bottomToken, height),
      left: insetLength(leftToken, width),
    };
  });
}

/** Distance de scroll pendant laquelle la scène d'intro reste à l'écran. */
export async function introScrollLength(page: Page): Promise<number> {
  return page
    .locator(INTRO)
    .evaluate(
      (section: HTMLElement) => section.offsetHeight - window.innerHeight,
    );
}

/**
 * Mène l'entrée de la Home à son terme (lettres, montée du titre, ouverture du média)
 * et renvoie le cadre de repos du masque. Indépendant du temps écoulé depuis le chargement.
 */
export async function waitForIntroRest(page: Page): Promise<Insets> {
  await expect(page.locator(INTRO_MEDIA)).toBeAttached();
  await scrollToY(page, 0);
  await page.locator(INTRO).evaluate((section) => {
    section.style.setProperty("--intro-progress", "0");
    for (const animation of section.getAnimations({ subtree: true })) {
      // Ne pas terminer le scrub GSAP de `--intro-progress` (sinon masque plein écran).
      if (animation instanceof CSSAnimation) {
        animation.play();
        animation.finish();
      }
    }
  });
  return introClip(page);
}

export async function scrollToY(page: Page, y: number): Promise<void> {
  await page.evaluate((top) => window.scrollTo(0, top), Math.round(y));
}

export function rgb(hex: string): string {
  const value = Number.parseInt(hex.replace("#", ""), 16);
  return `rgb(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255})`;
}
