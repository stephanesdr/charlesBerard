import { expect, test } from "./fixtures";

test.describe("About page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/about");
  });

  test("renders the structured content, active navigation and shared footer", async ({
    page,
  }) => {
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveAccessibleName("CHARLES BERARD");

    const sectionTitles = await page
      .locator("[data-about-section] > h2")
      .allTextContents();
    expect(sectionTitles).toEqual([
      "Bringing experiences to life through image.",
      "Skills",
      "Career",
    ]);

    await expect(page.getByRole("link", { name: "ABOUT" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.getByRole("link", { name: "HOME" })).not.toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.locator("footer")).toHaveCount(1);
    await expect(page.locator("footer[data-site-footer='contact']")).toHaveCount(
      1,
    );
    await expect(page.locator('a[href*="codepen.io"]')).toHaveCount(0);
    expect(await page.locator("body").textContent()).not.toContain("ByaNGod");
  });

  test("opens like Home: title at the centre, then at the top, without WebGL", async ({
    page,
  }) => {
    // Plus de hero Three.js : ni canvas, ni marqueur du shader.
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(page.locator("[data-about-shader]")).toHaveCount(0);
    // Pas de média ni de scène épinglée sur About.
    await expect(page.locator("[data-home-intro]")).toHaveCount(0);
    await expect(page.locator("[data-home-section='marquee']")).toHaveCount(0);

    const entering = await page.evaluate(() => {
      const heading = document.querySelector("h1")!;
      const editorial = document.querySelector("[data-about-editorial]")!;
      const animations = [
        ...heading.getAnimations(),
        ...editorial.getAnimations(),
      ];
      for (const animation of animations) {
        animation.pause();
        animation.currentTime = 0;
      }
      const rect = heading.getBoundingClientRect();
      return {
        names: animations.map((animation) =>
          animation instanceof CSSAnimation ? animation.animationName : "",
        ),
        centerOffset: Math.abs(rect.top + rect.height / 2 - innerHeight / 2),
        top: rect.top,
        viewport: innerHeight,
        editorialOpacity: getComputedStyle(editorial).opacity,
      };
    });

    expect(entering.names).toEqual(
      expect.arrayContaining(["intro-title-rise", "intro-follow-in"]),
    );
    // Au départ : titre centré, contenu encore invisible.
    expect(entering.centerOffset).toBeLessThan(entering.viewport * 0.08);
    expect(entering.editorialOpacity).toBe("0");

    const resting = await page.evaluate(() => {
      const heading = document.querySelector("h1")!;
      const editorial = document.querySelector("[data-about-editorial]")!;
      for (const animation of [
        ...heading.getAnimations(),
        ...editorial.getAnimations(),
      ]) {
        animation.finish();
      }
      const rect = heading.getBoundingClientRect();
      const chars = Array.from(
        heading.querySelectorAll("[data-char]"),
        (char) => char.getBoundingClientRect(),
      );
      return {
        top: rect.top,
        bottom: rect.bottom,
        editorialTop: editorial.getBoundingClientRect().top,
        editorialOpacity: getComputedStyle(editorial).opacity,
        centerOffset: Math.abs(
          (Math.min(...chars.map((char) => char.left)) +
            Math.max(...chars.map((char) => char.right))) /
            2 -
            innerWidth / 2,
        ),
      };
    });

    // À l'arrivée : titre en haut, centré, contenu visible juste dessous.
    expect(resting.top).toBeLessThan(entering.top - 80);
    expect(resting.top).toBeLessThan(entering.viewport * 0.25);
    expect(resting.centerOffset).toBeLessThan(2);
    expect(resting.editorialOpacity).toBe("1");
    expect(resting.editorialTop).toBeGreaterThan(resting.bottom);
  });

  test("matches the desktop editorial grid", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "mobile");
    await page.setViewportSize({ width: 1512, height: 1000 });

    const geometry = await page.evaluate(() => {
      const editorial = document.querySelector<HTMLElement>(
        "[data-about-editorial]",
      );
      const section = document.querySelector<HTMLElement>(
        '[data-about-section="approach"]',
      );
      const title = section?.querySelector<HTMLElement>("h2");
      const body = section?.querySelector<HTMLElement>("div");
      const footer = document.querySelector<HTMLElement>(
        "footer[data-site-footer]",
      );
      if (!editorial || !section || !title || !body || !footer) return null;

      return {
        editorial: editorial.getBoundingClientRect().toJSON(),
        title: title.getBoundingClientRect().toJSON(),
        body: body.getBoundingClientRect().toJSON(),
        footer: footer.getBoundingClientRect().toJSON(),
      };
    });

    expect(geometry).not.toBeNull();
    expect(geometry!.editorial.x).toBeCloseTo(80, 0);
    expect(geometry!.editorial.width).toBeCloseTo(1352, 0);
    expect(geometry!.title.width).toBeCloseTo(482, 0);
    expect(geometry!.body.width).toBeCloseTo(656, 0);
    expect(geometry!.body.x - geometry!.title.right).toBeCloseTo(214, 0);
    // Le footer partagé s'aligne sur la grille éditoriale.
    expect(geometry!.footer.x).toBeCloseTo(geometry!.editorial.x, 0);
    expect(geometry!.footer.width).toBeCloseTo(geometry!.editorial.width, 0);
  });

  test("stacks the editorial grid on mobile", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile");
    const positions = await page
      .locator('[data-about-section="approach"]')
      .evaluate((section) => {
        const title = section.querySelector("h2")!.getBoundingClientRect();
        const body = section.querySelector("div")!.getBoundingClientRect();
        return {
          columns: getComputedStyle(section).gridTemplateColumns,
          titleBottom: title.bottom,
          bodyTop: body.top,
          titleWidth: title.width,
          bodyWidth: body.width,
        };
      });

    expect(positions.columns.split(" ")).toHaveLength(1);
    expect(positions.bodyTop).toBeGreaterThan(positions.titleBottom);
    expect(Math.abs(positions.titleWidth - positions.bodyWidth)).toBeLessThan(
      1,
    );
  });

  test("reduced motion shows the title and content at rest", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload({ waitUntil: "commit" });
    await expect(page.locator("[data-about-editorial]")).toBeAttached();

    const state = await page.evaluate(() => {
      const heading = document.querySelector("h1")!;
      const editorial = document.querySelector("[data-about-editorial]")!;
      return {
        animations:
          heading.getAnimations().length + editorial.getAnimations().length,
        titleTop: heading.getBoundingClientRect().top,
        viewport: innerHeight,
        opacity: getComputedStyle(editorial).opacity,
      };
    });

    expect(state.animations).toBe(0);
    expect(state.titleTop).toBeLessThan(state.viewport * 0.25);
    expect(state.opacity).toBe("1");
  });

  test("keeps a single heading across navigation", async ({ page }) => {
    await page.getByRole("link", { name: "HOME" }).click();
    await expect(page).toHaveURL("/");
    await expect(page.locator("h1")).toHaveCount(1);
    await page.getByRole("link", { name: "ABOUT" }).click();
    await expect(page).toHaveURL("/about");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("footer")).toHaveCount(1);
  });
});
