import { expect, test } from "./fixtures";

test.describe("home sections", () => {
  test("renders unique h1 and section order", async ({ page }) => {
    await page.goto("/");

    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("[data-home-section='hero']")).toBeVisible();
    await expect(
      page.locator("[data-home-section='intro-media']"),
    ).toBeVisible();
    await expect(page.locator("[data-home-section='services']")).toBeVisible();
    await expect(page.locator("[data-home-section='manifesto']")).toBeVisible();
    await expect(page.locator("[data-home-section='index']")).toBeVisible();

    const order = await page.locator("[data-home-section]").evaluateAll((els) =>
      els.map((el) => el.getAttribute("data-home-section")),
    );
    expect(order).toEqual([
      "hero",
      "intro-media",
      "marquee",
      "services",
      "manifesto",
      "index",
    ]);

    // Le média d'intro passe devant le titre.
    const stacking = await page.evaluate(() => ({
      title: Number(
        getComputedStyle(document.querySelector("[data-home-section='hero']")!)
          .zIndex,
      ),
      media: Number(
        getComputedStyle(
          document.querySelector("[data-home-section='intro-media']")!,
        ).zIndex,
      ),
    }));
    expect(stacking.media).toBeGreaterThan(stacking.title);
  });

  test("marquee is a fixed, decorative foreground layer that blends with the page", async ({
    page,
  }) => {
    await page.goto("/");
    const marquee = page.locator("[data-home-section='marquee']");

    // Décoratif : hors de l'arbre d'accessibilité, sans clic ni tabulation.
    await expect(marquee).toHaveAttribute("aria-hidden", "true");
    await expect(marquee).toHaveCSS("pointer-events", "none");
    expect(await marquee.locator("a, button, [tabindex]").count()).toBe(0);

    await expect(marquee).toHaveCSS("position", "fixed");
    await expect(marquee).toHaveCSS("mix-blend-mode", "difference");

    // Premier plan : au-dessus de la grille projets, sous la navigation.
    const layers = await page.evaluate(() => {
      const z = (selector: string) =>
        Number(getComputedStyle(document.querySelector(selector)!).zIndex);
      return {
        marquee: z("[data-home-section='marquee']"),
        index: z("[data-home-section='index']"),
        header: z("header.site-header"),
      };
    });
    expect(layers.marquee).toBeGreaterThan(layers.index);
    expect(layers.marquee).toBeLessThan(layers.header);

    // Masqué pendant l'intro, puis persistant jusqu'en bas de page.
    await expect(marquee).toHaveCSS("opacity", "0");

    const index = page.locator("[data-home-section='index']");
    await index.evaluate((element) =>
      window.scrollTo(
        0,
        element.getBoundingClientRect().top + window.scrollY + 400,
      ),
    );
    await expect(marquee).toHaveCSS("opacity", "1");
    const box = await marquee.boundingBox();
    const viewport = page.viewportSize()!;
    expect(box).not.toBeNull();
    expect(box!.y + box!.height).toBeCloseTo(viewport.height, 0);

    // Le bandeau recouvre la grille mais laisse passer les clics.
    const marqueeTakesClicks = await page.evaluate(() =>
      Boolean(
        document
          .elementFromPoint(Math.round(innerWidth / 2), innerHeight - 50)
          ?.closest("[data-home-section='marquee']"),
      ),
    );
    expect(marqueeTakesClicks).toBe(false);

    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await expect(marquee).toHaveCSS("opacity", "1");
  });
});
