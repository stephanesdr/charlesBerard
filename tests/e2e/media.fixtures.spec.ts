import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

/**
 * Médias de projet sur la page de démonstration `/dev/media` (développement uniquement) :
 * vidéos à la demande, replis, images responsives et contenu Sanity ancien.
 */

const fixture = (page: Page, id: string) =>
  page.locator(`[data-fixture='${id}']`);

test.describe("project media", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/dev/media");
  });

  test("no video byte is requested before the visitor asks for playback", async ({
    page,
  }) => {
    const requests: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/dev/media/video")) {
        requests.push(request.url());
      }
    });

    await page.reload({ waitUntil: "networkidle" });
    // Toute la page défile : les vidéos hors écran ne se chargent pas en entrant dans l'écran.
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await page.waitForTimeout(500);
    expect(requests).toEqual([]);

    for (const video of await page.locator("video").all()) {
      await expect(video).toHaveAttribute("preload", "none");
      await expect(video).toHaveJSProperty("paused", true);
    }

    await page.evaluate(() => window.scrollTo(0, 0));
    await fixture(page, "video")
      .getByRole("button", { name: "Play video: Playable fixture" })
      .click();
    await expect.poll(() => requests.length).toBeGreaterThan(0);
  });

  test("plays on demand from the keyboard, then hands over to native controls", async ({
    page,
  }) => {
    const box = fixture(page, "video");
    const video = box.locator("video");
    const play = box.getByRole("button", {
      name: "Play video: Playable fixture",
    });

    // Avant lecture : poster visible, vidéo nommée, pas de contrôles natifs.
    await expect(box.locator("img")).toBeVisible();
    await expect(video).toHaveAttribute("aria-label", "Playable fixture");
    await expect(video).toHaveJSProperty("controls", false);

    await play.focus();
    await page.keyboard.press("Enter");

    await expect(video).toHaveJSProperty("paused", false);
    await expect(video).toHaveJSProperty("controls", true);
    await expect(video).toHaveAttribute("playsinline", "");
    await expect(play).toHaveCount(0);
    // Le focus passe à la vidéo : les contrôles natifs restent utilisables au clavier.
    await expect(video).toBeFocused();
    await expect
      .poll(() =>
        video.evaluate((element: HTMLVideoElement) => element.currentTime),
      )
      .toBeGreaterThan(0);
    await expect(box.locator("[data-media-video]")).toHaveAttribute(
      "data-media-state",
      "playing",
    );
  });

  test("falls back to the MP4 when the WebM variant cannot be loaded", async ({
    page,
  }) => {
    const box = fixture(page, "video-source-fallback");
    const video = box.locator("video");

    const sources = await video
      .locator("source")
      .evaluateAll((elements) =>
        elements.map((element) => element.getAttribute("type")),
      );
    expect(sources).toEqual(["video/webm", "video/mp4"]);

    await box.getByRole("button").click();
    await expect(video).toHaveJSProperty("paused", false);
    // La lecture avance, et c'est bien le MP4 qui est lu.
    await expect
      .poll(() =>
        video.evaluate((element: HTMLVideoElement) => ({
          playing: element.currentTime > 0,
          missing: element.currentSrc.includes("file=missing"),
        })),
      )
      .toEqual({ playing: true, missing: false });
    await expect(box.locator("[data-media-video]")).toHaveAttribute(
      "data-media-state",
      "playing",
    );
  });

  test("keeps the poster when playback fails, or a placeholder without one", async ({
    page,
  }) => {
    const broken = fixture(page, "video-broken");
    await broken.getByRole("button").click();
    await expect(broken.locator("[data-media-video]")).toHaveAttribute(
      "data-media-state",
      "failed",
    );
    await expect(broken.locator("img")).toBeVisible();
    await expect(broken.locator("video")).toHaveCount(0);
    await expect(broken.getByRole("button")).toHaveCount(0);

    const bare = fixture(page, "video-broken-no-poster");
    await bare.getByRole("button").click();
    await expect(bare.locator("[data-media-video]")).toHaveAttribute(
      "data-media-state",
      "failed",
    );
    await expect(
      bare.getByRole("img", { name: /placeholder/i }),
    ).toBeVisible();

    // Vidéo sans fichier : son poster, sans lecteur.
    const posterOnly = fixture(page, "video-poster-only");
    await expect(posterOnly.locator("img")).toBeVisible();
    await expect(posterOnly.locator("img")).toHaveAttribute(
      "alt",
      "Video without file fixture",
    );
    await expect(posterOnly.locator("video")).toHaveCount(0);
    await expect(posterOnly.getByRole("button")).toHaveCount(0);

    await expect(
      fixture(page, "empty").getByRole("img", { name: /placeholder/i }),
    ).toBeVisible();
  });

  test("a video cover inside a link stays a poster, with no nested control", async ({
    page,
  }) => {
    const link = fixture(page, "video-in-link").getByRole("link");
    await expect(link.locator("img")).toBeVisible();
    await expect(link.locator("img")).toHaveAttribute("alt", "Playable fixture");
    await expect(link.locator("video")).toHaveCount(0);
    await expect(link.locator("button")).toHaveCount(0);
  });

  test("images reserve their space and offer a responsive srcset from Sanity", async ({
    page,
  }) => {
    const image = fixture(page, "image").locator("img");
    await expect(image).toHaveAttribute("width", "1600");
    await expect(image).toHaveAttribute("height", "2400");
    await expect(image).toHaveAttribute("sizes", "20rem");
    await expect(image).toHaveAttribute("loading", "lazy");
    await expect(image).toHaveAttribute("alt", "Portrait fixture");

    const candidates = await image.evaluate((element) =>
      (element.getAttribute("srcset") ?? "").split(",").map((candidate) => {
        const [url, descriptor] = candidate.trim().split(/\s+/);
        const params = new URL(url).searchParams;
        return {
          host: new URL(url).host,
          width: Number(params.get("w")),
          descriptor: Number.parseInt(descriptor, 10),
          auto: params.get("auto"),
          fit: params.get("fit"),
        };
      }),
    );

    // Plusieurs largeurs, servies directement par le CDN Sanity dans le bon format.
    expect(candidates.length).toBeGreaterThan(3);
    for (const candidate of candidates) {
      expect(candidate.host).toBe("cdn.sanity.io");
      expect(candidate.width).toBe(candidate.descriptor);
      expect(candidate.auto).toBe("format");
      expect(candidate.fit).toBe("max");
    }
    expect(Math.min(...candidates.map((c) => c.width))).toBeLessThanOrEqual(640);
    expect(Math.max(...candidates.map((c) => c.width))).toBeGreaterThanOrEqual(
      1920,
    );

    // La place est réservée au bon ratio avant le chargement : pas de saut de mise en page.
    const ratio = await image.evaluate(
      (element) => element.clientWidth / element.clientHeight,
    );
    expect(ratio).toBeCloseTo(1600 / 2400, 2);

    // Le navigateur choisit un candidat proportionné à l'emplacement (20rem), pas l'original.
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() => image.evaluate((element: HTMLImageElement) => element.currentSrc))
      .toContain("cdn.sanity.io");
    const chosen = await image.evaluate((element: HTMLImageElement) =>
      Number(new URL(element.currentSrc).searchParams.get("w")),
    );
    const dpr = await page.evaluate(() => window.devicePixelRatio);
    expect(chosen).toBeGreaterThanOrEqual(320 * dpr);
    expect(chosen).toBeLessThanOrEqual(640 * dpr);
  });

  test("the priority image loads first, with its responsive candidates", async ({
    page,
  }) => {
    // Cas du poster d'intro : seule image de la page à ne pas être différée.
    const image = fixture(page, "image-priority").locator("img");
    await expect(image).toHaveAttribute("loading", "eager");
    await expect(image).toHaveAttribute("fetchpriority", "high");
    await expect(image).toHaveAttribute("sizes", "100vw");

    const srcset = await image.getAttribute("srcset");
    expect(srcset).toContain("cdn.sanity.io");
    expect(srcset).toContain("w=640");
    expect(srcset).toContain("w=3840");

    // Les autres images de la page restent différées.
    const eager = await page.evaluate(
      () =>
        Array.from(document.querySelectorAll("img")).filter(
          (img) => img.getAttribute("loading") !== "lazy",
        ).length,
    );
    expect(eager).toBe(1);
  });

  test("a mixed home row keeps its layout and order", async ({ page }) => {
    const row = fixture(page, "row").locator("[data-media-row='pair']");
    const slots = row.locator(".relative.overflow-hidden");
    await expect(slots).toHaveCount(2);
    await expect(slots.nth(0).locator("video")).toHaveCount(1);
    await expect(slots.nth(1).locator("video")).toHaveCount(0);
    await expect(slots.nth(1).locator("img")).toHaveAttribute(
      "alt",
      "Portrait fixture",
    );
    await expect(row).toContainText("Rangée mixte vidéo + image.");
  });

  test("a mixed gallery keeps legacy images, drops unusable entries and opens the lightbox", async ({
    page,
  }) => {
    const gallery = fixture(page, "gallery");

    // Ordre conservé : image, vidéo, ancienne image sans `_type`. L'entrée vide et la
    // vidéo sans fichier ni poster sont écartées.
    const kinds = await gallery
      .locator("[data-media-gallery] > *")
      .evaluateAll((cells) =>
        cells.map((cell) =>
          cell.querySelector("video") ? "video" : cell.tagName.toLowerCase(),
        ),
      );
    expect(kinds).toEqual(["button", "video", "button"]);

    await expect(page.locator(".yarl__root")).toHaveCount(0);
    await gallery
      .getByRole("button", { name: "Open Legacy image fixture in fullscreen" })
      .click();

    // La seconde image ouvre la seconde diapositive : les vidéos ne décalent pas l'index.
    const dialog = page.locator(".yarl__root");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.locator(".yarl__slide_current img"),
    ).toHaveAttribute("alt", "Legacy image fixture");

    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });
});
