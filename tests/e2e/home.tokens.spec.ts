import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { rgb } from "./helpers";

async function readTheme(page: Page) {
  return page.evaluate(() => {
    const body = getComputedStyle(document.body);
    const active = document.querySelector("nav a[aria-current='page']");
    const idle = document.querySelector("nav a:not([aria-current])");
    const footer = document.querySelector("footer[data-site-footer]");
    const marquee = document.querySelector("[data-home-section='marquee']");
    const style = (element: Element | null) =>
      element ? getComputedStyle(element) : null;

    return {
      fontFamily: body.fontFamily,
      background: body.backgroundColor,
      color: body.color,
      colorScheme: getComputedStyle(document.documentElement).colorScheme,
      activeNav: style(active)?.backgroundColor,
      activeNavText: style(active)?.color,
      idleNav: style(idle)?.backgroundColor,
      idleNavText: style(idle)?.color,
      footerPanel: style(footer)?.backgroundColor,
      footerText: style(footer)?.color,
      marquee: style(marquee)?.color,
    };
  });
}

const light = {
  background: rgb("#fef5f9"),
  color: rgb("#212a37"),
  activeNav: rgb("#8537f9"),
  activeNavText: rgb("#fef5f9"),
  idleNav: rgb("#2ec864"),
  idleNavText: rgb("#212a37"),
  footerPanel: "rgba(133, 55, 249, 0.1)",
  footerText: rgb("#212a37"),
  marquee: rgb("#fef5f9"),
};

// Figma « Site Ch Home » (node 1:55).
const dark = {
  background: rgb("#080022"),
  color: rgb("#8b9eb9"),
  activeNav: rgb("#2ec864"),
  activeNavText: rgb("#080022"),
  idleNav: rgb("#8b9eb9"),
  idleNavText: rgb("#080022"),
  footerPanel: "rgba(133, 55, 249, 0.1)",
  footerText: rgb("#8b9eb9"),
  marquee: rgb("#8b9eb9"),
};

test.describe("theme tokens", () => {
  test("light theme uses the Neue Montreal stack and Figma colours", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    await expect(page.locator("h1")).toBeVisible();

    const theme = await readTheme(page);
    expect(theme.fontFamily).toMatch(/Neue Montreal/i);
    expect(theme.colorScheme).toBe("light");
    expect(theme).toMatchObject(light);
  });

  test("dark theme follows the system setting", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");

    const theme = await readTheme(page);
    expect(theme.colorScheme).toBe("dark");
    expect(theme).toMatchObject(dark);

    const meta = await page
      .locator('meta[name="theme-color"][media*="dark"]')
      .getAttribute("content");
    expect(meta?.toLowerCase()).toBe("#080022");
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("the theme comes from CSS alone, so it is right at first paint", async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: "dark" });
      await page.goto("/");
      expect(await readTheme(page)).toMatchObject(dark);

      await page.emulateMedia({ colorScheme: "light" });
      await page.goto("/");
      expect(await readTheme(page)).toMatchObject(light);
    });

    test("the page stays readable: no pinned scene, marquee shown", async ({
      page,
    }) => {
      await page.goto("/");

      const layout = await page.evaluate(() => {
        const section =
          document.querySelector<HTMLElement>("[data-home-intro]")!;
        const stage = document.querySelector(".home-intro-stage")!;
        const marquee = document.querySelector(
          "[data-home-section='marquee']",
        )!;
        return {
          extraScroll: section.offsetHeight - innerHeight,
          position: getComputedStyle(stage).position,
          marquee: getComputedStyle(marquee).opacity,
        };
      });

      expect(Math.abs(layout.extraScroll)).toBeLessThan(2);
      expect(layout.position).toBe("relative");
      expect(layout.marquee).toBe("1");
      await expect(page.locator("h1")).toBeVisible();
    });
  });

  test("switches live with the system setting, on Home and About", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/about");
    expect(await readTheme(page)).toMatchObject({
      background: light.background,
      color: light.color,
      footerText: light.footerText,
    });

    // Les pastilles de navigation ont une transition de couleur : on attend l'état final.
    await page.emulateMedia({ colorScheme: "dark" });
    await expect
      .poll(() => readTheme(page))
      .toMatchObject({
        background: dark.background,
        color: dark.color,
        activeNav: dark.activeNav,
        idleNav: dark.idleNav,
        footerPanel: dark.footerPanel,
        footerText: dark.footerText,
      });

    await page.emulateMedia({ colorScheme: "light" });
    await expect
      .poll(async () => (await readTheme(page)).background)
      .toBe(light.background);
  });

  test("the embedded Studio keeps its own theme", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");
    expect((await readTheme(page)).background).toBe(dark.background);

    // Le layout du Studio pose ce marqueur : les tokens sombres du site ne s'appliquent plus.
    await page.evaluate(() =>
      document.body.setAttribute("data-studio-root", ""),
    );
    await expect
      .poll(async () => (await readTheme(page)).background)
      .toBe(light.background);
  });

  test("text keeps a readable contrast in both themes", async ({ page }) => {
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      await page.goto("/");

      const ratios = await page.evaluate(() => {
        const channel = (value: number) => {
          const c = value / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        };
        const parse = (value: string) =>
          (value.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
        const luminance = ([r, g, b]: number[]) =>
          0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
        const contrast = (a: string, b: string) => {
          const [hi, lo] = [luminance(parse(a)), luminance(parse(b))].sort(
            (x, y) => y - x,
          );
          return (hi + 0.05) / (lo + 0.05);
        };
        // Résout la couleur d'un token via le canvas : mêmes valeurs que le rendu.
        const resolve = (token: string) => {
          const probe = document.createElement("span");
          probe.style.color = `var(${token})`;
          document.body.append(probe);
          const context = document.createElement("canvas").getContext("2d")!;
          context.fillStyle = getComputedStyle(probe).color;
          context.fillRect(0, 0, 1, 1);
          probe.remove();
          const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
          return `rgb(${r}, ${g}, ${b})`;
        };

        const surface = resolve("--color-surface");
        return {
          ink: contrast(resolve("--color-ink"), surface),
          inkMuted: contrast(resolve("--color-ink-muted"), surface),
          accentText: contrast(resolve("--color-accent-text"), surface),
          navActive: contrast(
            resolve("--color-nav-active-ink"),
            resolve("--color-nav-active"),
          ),
          navIdle: contrast(
            resolve("--color-nav-idle-ink"),
            resolve("--color-nav-idle"),
          ),
        };
      });

      // WCAG AA pour du texte courant ; l'accent sert à des intertitres en gras.
      expect(ratios.ink, `${colorScheme} ink`).toBeGreaterThanOrEqual(7);
      expect(ratios.inkMuted, `${colorScheme} muted`).toBeGreaterThanOrEqual(4.5);
      expect(ratios.navActive, `${colorScheme} nav`).toBeGreaterThanOrEqual(4.5);
      expect(ratios.navIdle, `${colorScheme} nav idle`).toBeGreaterThanOrEqual(4.5);
      expect(ratios.accentText, `${colorScheme} accent`).toBeGreaterThanOrEqual(3);
    }
  });
});
