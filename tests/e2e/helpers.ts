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
    const value = getComputedStyle(element).clipPath;
    const match = /^inset\(([^)]*)\)$/.exec(value);
    if (!match) throw new Error(`Unexpected clip-path: ${value}`);

    const parts = match[1].trim().split(/\s+/).map(Number.parseFloat);
    const top = parts[0];
    const right = parts[1] ?? top;
    const bottom = parts[2] ?? top;
    const left = parts[3] ?? right;
    return { top, right, bottom, left };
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
  await page.locator(INTRO).evaluate((section) => {
    for (const animation of section.getAnimations({ subtree: true })) {
      animation.finish();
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
