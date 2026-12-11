import { expect, test } from "./fixtures";
import { introClip } from "./helpers";

test.describe("home quality", () => {
  test("images, overflow, reduced motion and LCP", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
    await page.goto("/");

    const overflow = await page.evaluate(() => ({
      html: getComputedStyle(document.documentElement).overflow,
      body: getComputedStyle(document.body).overflow,
    }));
    expect(overflow.html).toBe("visible");
    expect(overflow.body).toBe("visible");

    const imageAudit = await page.evaluate(() => {
      const images = Array.from(document.querySelectorAll("img"));
      return images.map((img) => ({
        alt: img.getAttribute("alt"),
        sizes: img.getAttribute("sizes"),
        srcset: img.getAttribute("srcset"),
        loading: img.getAttribute("loading"),
      }));
    });

    for (const image of imageAudit) {
      expect(image.alt).not.toBeNull();
      expect(image.sizes).toBeTruthy();
      // Chaque image propose plusieurs largeurs, servies par le CDN Sanity.
      expect(image.srcset).toContain("cdn.sanity.io");
      expect(image.srcset?.split(",").length).toBeGreaterThan(3);
    }

    // Une seule ressource prioritaire : le média d'intro. Tout le reste est différé.
    await expect(page.locator("[data-lcp='true']")).toHaveCount(1);
    await expect(
      page.locator("[data-home-section='intro-media'][data-lcp='true']"),
    ).toHaveCount(1);
    const eagerOutsideIntro = await page.evaluate(
      () =>
        Array.from(document.querySelectorAll("img")).filter(
          (img) =>
            img.getAttribute("loading") !== "lazy" &&
            !img.closest("[data-home-section='intro-media']"),
        ).length,
    );
    expect(eagerOutsideIntro).toBe(0);

    // Premier écran : titre en haut, cadre du média centré dessous.
    const clip = await introClip(page);
    const firstViewport = await page.evaluate(() => {
      const title = document
        .querySelector("[data-home-section='hero'] h1")!
        .getBoundingClientRect();
      return {
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        titleBottom: title.bottom,
      };
    });
    expect(clip.left).toBeCloseTo(clip.right, 1);
    expect(firstViewport.titleBottom).toBeLessThan(clip.top);

    if (firstViewport.viewportWidth >= 1100) {
      expect(clip.top).toBeLessThan(firstViewport.viewportHeight * 0.5);
      // Le cadre descend jusqu'au bas de l'écran.
      expect(clip.bottom).toBeLessThan(1);

      const titleCenter = await page
        .locator("[data-home-section='hero'] [data-char]")
        .evaluateAll((nodes) => {
          const boxes = nodes.map((node) => node.getBoundingClientRect());
          const left = Math.min(...boxes.map((box) => box.left));
          const right = Math.max(...boxes.map((box) => box.right));
          return (left + right) / 2;
        });
      expect(
        Math.abs(titleCenter - firstViewport.viewportWidth / 2),
      ).toBeLessThan(2);
    }

    const introVideo = page.locator("[data-home-section='intro-media'] video");
    if (await introVideo.count()) {
      await expect(introVideo).toHaveJSProperty("paused", true);
      await expect(
        page.getByRole("button", { name: "Play intro video" }),
      ).toBeVisible();
    }

    const caption = page.locator("[data-media-row] p").first();
    if (await caption.count()) {
      await expect(caption).toHaveCSS("font-size", "14px");
    }

    // Mouvement réduit : les lettres du titre sont à leur place, sans animation.
    const chars = page.locator("[data-char]");
    await expect(chars.first()).toHaveCSS("animation-name", "none");
    const charOffset = await chars.first().evaluate((element) => {
      const parent = element.parentElement!.getBoundingClientRect();
      return Math.abs(element.getBoundingClientRect().top - parent.top);
    });
    expect(charOffset).toBeLessThan(1);

    const color = await page.evaluate(
      () => getComputedStyle(document.body).color,
    );
    expect(color).toBe("rgb(33, 42, 55)");
  });
});
