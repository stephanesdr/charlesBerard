import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const footer = "footer[data-site-footer='contact']";

async function readFooter(page: Page) {
  return page.locator(footer).evaluate((element) => {
    const links = Array.from(element.querySelectorAll("a"), (link) => ({
      text: link.textContent?.trim() ?? "",
      href: link.getAttribute("href") ?? "",
    }));
    const tagline = element.querySelector("p");
    const rect = element.getBoundingClientRect();
    return {
      tagline: tagline?.textContent?.trim() ?? "",
      links,
      textAlign: getComputedStyle(tagline ?? element).textAlign,
      background: getComputedStyle(element).backgroundColor,
      centerOffset: Math.abs(rect.left + rect.width / 2 - innerWidth / 2),
      width: rect.width,
      insideMain: Boolean(element.closest("main")),
    };
  });
}

test.describe("shared contact footer", () => {
  test("Home and About show the same footer, once, outside main", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("footer")).toHaveCount(1);
    const home = await readFooter(page);

    await page.goto("/about");
    await expect(page.locator("footer")).toHaveCount(1);
    const about = await readFooter(page);

    // Même contenu sur les deux pages.
    expect(about.tagline).toBe(home.tagline);
    expect(about.links).toEqual(home.links);
    expect(about.width).toBeCloseTo(home.width, 0);

    // Panneau centré dans la grille, accroche au-dessus des coordonnées.
    expect(home.tagline.length).toBeGreaterThan(0);
    expect(home.textAlign).toBe("center");
    expect(home.centerOffset).toBeLessThan(1);
    expect(home.background).toBe("rgba(133, 55, 249, 0.1)");
    expect(home.insideMain).toBe(false);

    // Coordonnées : liens d'appel et d'e-mail, pas de lien vers /contact.
    expect(home.links.length).toBeGreaterThan(0);
    for (const link of home.links) {
      expect(link.href).toMatch(/^(tel:\+?\d+|mailto:\S+@\S+)$/);
      if (link.href.startsWith("mailto:")) {
        expect(link.href).toBe(`mailto:${link.text}`);
      } else {
        expect(link.href).toBe(`tel:${link.text.replace(/[^\d+]/g, "")}`);
      }
    }
  });

  test("the fixed marquee never covers the footer at the end of Home", async ({
    page,
  }) => {
    await page.goto("/");
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await expect(page.locator("[data-home-section='marquee']")).toHaveCSS(
      "opacity",
      "1",
    );

    const gap = await page.evaluate((selector) => {
      const panel = document.querySelector(selector)!.getBoundingClientRect();
      const marquee = document
        .querySelector("[data-home-section='marquee']")!
        .getBoundingClientRect();
      return marquee.top - panel.bottom;
    }, footer);
    expect(gap).toBeGreaterThanOrEqual(0);
  });

  test("other pages keep the settings footer", async ({ page }) => {
    await page.goto("/contact");
    await expect(page.locator("footer")).toHaveCount(1);
    await expect(page.locator(footer)).toHaveCount(0);
  });
});
