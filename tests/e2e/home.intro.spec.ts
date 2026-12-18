import { expect, test } from "./fixtures";
import {
  introClip,
  introScrollLength,
  scrollToY,
  waitForIntroRest,
} from "./helpers";

const title = "[data-home-section='hero'] h1";
const marquee = "[data-home-section='marquee']";

test.describe("home intro", () => {
  test("title enters at the centre, rises, then the media opens", async ({
    page,
  }) => {
    await page.goto("/");

    // On ramène les animations d'entrée à leur début, quel que soit le temps écoulé :
    // le titre doit être centré dans le viewport et le média fermé.
    const entering = await page.evaluate((selector) => {
      const heading = document.querySelector(selector)!;
      const media = document.querySelector("[data-home-section='intro-media']")!;
      for (const animation of [
        ...heading.getAnimations(),
        ...media.getAnimations(),
      ]) {
        if (!(animation instanceof CSSAnimation)) continue;
        animation.pause();
        animation.currentTime = 0;
      }
      const rect = heading.getBoundingClientRect();
      return {
        centerOffset: Math.abs(rect.top + rect.height / 2 - innerHeight / 2),
        top: rect.top,
        animations: [
          ...heading.getAnimations(),
          ...media.getAnimations(),
        ].map((animation) =>
          animation instanceof CSSAnimation ? animation.animationName : "",
        ),
      };
    }, title);
    expect(entering.animations).toEqual(
      expect.arrayContaining(["intro-title-rise", "intro-media-reveal"]),
    );
    const closed = await introClip(page);

    const rest = await waitForIntroRest(page);
    const resting = await page.evaluate((selector) => {
      const rect = document.querySelector(selector)!.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, height: innerHeight };
    }, title);

    // Le titre a quitté le centre pour le haut de page.
    expect(entering.centerOffset).toBeLessThan(resting.height * 0.08);
    expect(resting.top).toBeLessThan(entering.top - 80);
    expect(resting.top).toBeLessThan(resting.height * 0.25);

    // Le masque s'est ouvert verticalement, sans changer de largeur.
    expect(closed.top).toBeGreaterThan(rest.top + 8);
    expect(closed.left).toBeCloseTo(rest.left, 0);

    // Au repos : cadre 3∶2 centré ; peut chevaucher le titre (z-index média).
    expect(rest.left).toBeGreaterThan(2);
    expect(rest.left).toBeCloseTo(rest.right, 1);
    const centered = await page.evaluate((insets) => {
      const box = document
        .querySelector("[data-home-section='intro-media']")!
        .getBoundingClientRect();
      const width = box.width - insets.left - insets.right;
      const height = box.height - insets.top - insets.bottom;
      const midX = box.left + insets.left + width / 2;
      const midY = box.top + insets.top + height / 2;
      return {
        offsetX: Math.abs(midX - (box.left + box.width / 2)),
        offsetY: Math.abs(midY - (box.top + box.height / 2)),
      };
    }, rest);
    expect(centered.offsetX).toBeLessThan(2);
    expect(centered.offsetY).toBeLessThan(2);

    await expect(page.locator(marquee)).toHaveCSS("opacity", "0");
  });

  test("scroll opens the mask symmetrically to the viewport edges, then releases", async ({
    page,
  }) => {
    await page.goto("/");
    const rest = await waitForIntroRest(page);
    const length = await introScrollLength(page);
    expect(length).toBeGreaterThan(300);

    const stage = page.locator(".home-intro-stage");
    const stageTop = () => stage.evaluate((el) => el.getBoundingClientRect().top);

    // À mi-course : chaque retrait a diminué de moitié, les côtés restent égaux.
    await scrollToY(page, length / 2);
    await expect
      .poll(async () => (await introClip(page)).left, { timeout: 5_000 })
      .toBeCloseTo(rest.left / 2, 0);
    const half = await introClip(page);
    expect(half.left).toBeCloseTo(half.right, 1);
    expect(half.top).toBeCloseTo(rest.top / 2, 0);
    // L'écran reste épinglé pendant l'ouverture.
    expect(Math.abs(await stageTop())).toBeLessThan(1);
    await expect(page.locator(marquee)).toHaveCSS("opacity", "0");

    // Le contrôle vidéo reste dans la partie visible du masque.
    const toggle = page.locator("[data-media-toggle]");
    if (await toggle.count()) {
      const box = await toggle.boundingBox();
      const viewport = page.viewportSize()!;
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(half.left);
      expect(box!.y).toBeGreaterThanOrEqual(half.top);
      expect(box!.y + box!.height).toBeLessThanOrEqual(
        viewport.height - half.bottom + 1,
      );
    }

    // Fin de course : bord à bord.
    await scrollToY(page, length);
    await expect
      .poll(async () => {
        const clip = await introClip(page);
        return clip.top + clip.right + clip.bottom + clip.left;
      }, { timeout: 5_000 })
      .toBeLessThan(0.5);

    // En plein écran, le contrôle vidéo laisse la place au bandeau qui va apparaître.
    if (await toggle.count()) {
      const overlap = await page.evaluate(() => {
        const control = document
          .querySelector("[data-media-toggle]")!
          .getBoundingClientRect();
        const band = document
          .querySelector("[data-home-section='marquee']")!
          .getBoundingClientRect();
        return control.bottom - band.top;
      });
      expect(overlap).toBeLessThanOrEqual(0);
    }

    // Le scroll principal reprend : la scène part vers le haut, le bandeau apparaît.
    await scrollToY(page, length + 300);
    await expect.poll(stageTop, { timeout: 5_000 }).toBeLessThan(-250);
    await expect(page.locator(marquee)).toHaveCSS("opacity", "1");
    await expect(page.locator("[data-home-intro]")).toHaveAttribute(
      "data-intro-released",
      "",
    );

    // Retour arrière : le masque se referme sur le même cadre, le bandeau se retire.
    await scrollToY(page, 0);
    await expect
      .poll(async () => (await introClip(page)).left, { timeout: 5_000 })
      .toBeCloseTo(rest.left, 0);
    const back = await introClip(page);
    expect(back.top).toBeCloseTo(rest.top, 0);
    expect(back.left).toBeCloseTo(back.right, 1);
    await expect(page.locator(marquee)).toHaveCSS("opacity", "0");
  });

  test("fast scrolling settles the entrance without locking the page", async ({
    page,
  }) => {
    await page.goto("/");
    const length = await introScrollLength(page);

    const overflow = await page.evaluate(() => ({
      html: getComputedStyle(document.documentElement).overflow,
      body: getComputedStyle(document.body).overflow,
    }));
    expect(overflow).toEqual({ html: "visible", body: "visible" });

    // Scroll immédiat pendant l'entrée : la page suit, l'entrée saute à son état final.
    await scrollToY(page, length + 400);
    await expect
      .poll(() => page.evaluate(() => window.scrollY), { timeout: 5_000 })
      .toBeGreaterThan(length + 300);
    await expect(page.locator("[data-home-intro]")).toHaveAttribute(
      "data-intro-settled",
      "",
    );
    await expect(page.locator(marquee)).toHaveCSS("opacity", "1");

    await expect(page.locator("[data-home-section='services']")).toBeInViewport();
    const clip = await introClip(page);
    expect(clip.top + clip.left).toBeLessThan(0.5);
  });

  test("plays the entrance when arriving from a scrolled page", async ({
    page,
  }) => {
    await page.goto("/about");
    await scrollToY(page, 1600);
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(1500);
    // La navigation se masque au scroll : on déclenche le lien directement.
    await page
      .getByRole("link", { name: "HOME" })
      .evaluate((link: HTMLElement) => link.click());
    // En dev, la première navigation interne peut attendre la compilation de la route.
    await expect(page).toHaveURL("/", { timeout: 20_000 });

    const intro = page.locator("[data-home-intro]");
    await expect(intro).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeLessThan(2);

    // L'entrée n'a pas été sautée : ses animations sont en place et le bandeau attend.
    await expect(intro).not.toHaveAttribute("data-intro-settled", "");
    const animations = await page.evaluate(() =>
      document
        .querySelector("[data-home-section='hero'] h1")!
        .getAnimations()
        .map((animation) =>
          animation instanceof CSSAnimation ? animation.animationName : "",
        ),
    );
    expect(animations).toContain("intro-title-rise");
    await expect(page.locator(marquee)).toHaveCSS("opacity", "0");
  });

  test("reduced motion shows the final state in normal flow", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    const layout = await page.evaluate(() => {
      const section = document.querySelector<HTMLElement>("[data-home-intro]")!;
      const stage = document.querySelector(".home-intro-stage")!;
      const heading = document
        .querySelector("[data-home-section='hero'] h1")!
        .getBoundingClientRect();
      return {
        extraScroll: section.offsetHeight - innerHeight,
        position: getComputedStyle(stage).position,
        titleTop: heading.top,
        viewport: innerHeight,
      };
    });

    // Pas de scène prolongée ni d'écran épinglé ; le titre est déjà à sa place.
    expect(Math.abs(layout.extraScroll)).toBeLessThan(2);
    expect(layout.position).toBe("relative");
    expect(layout.titleTop).toBeLessThan(layout.viewport * 0.25);

    const clip = await introClip(page);
    expect(clip.left).toBeGreaterThan(8);
    expect(clip.left).toBeCloseTo(clip.right, 1);

    await expect(page.locator(marquee)).toHaveCSS("opacity", "1");
    await expect(page.locator(".site-marquee-track")).toHaveCSS(
      "animation-name",
      "none",
    );

    // Pas de lecture automatique : la vidéo attend le bouton.
    const video = page.locator("[data-home-section='intro-media'] video");
    if (await video.count()) {
      await expect(video).toHaveJSProperty("paused", true);
      const play = page.getByRole("button", { name: "Play intro video" });
      await expect(play).toBeVisible();
      // Bien visible, et au-dessus du bandeau présent dès le départ.
      await expect(play).toHaveCSS("opacity", "1");
      const overlap = await page.evaluate(() => {
        const control = document
          .querySelector("[data-media-toggle]")!
          .getBoundingClientRect();
        const band = document
          .querySelector("[data-home-section='marquee']")!
          .getBoundingClientRect();
        return control.bottom - band.top;
      });
      expect(overlap).toBeLessThanOrEqual(0);
    }
  });

  test("intro video attempts muted autoplay and offers keyboard playback if refused", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        const intro = this.closest("[data-home-section='intro-media']");
        if (intro && !intro.hasAttribute("data-test-autoplay-refused")) {
          intro.setAttribute("data-test-autoplay-refused", "");
          return Promise.reject(new DOMException("Autoplay denied", "NotAllowedError"));
        }
        return play.call(this);
      };
    });
    await page.goto("/");
    const video = page.locator("[data-home-section='intro-media'] video");
    test.skip((await video.count()) === 0, "The CMS intro media is an image.");

    await expect(video).toHaveJSProperty("muted", true);
    await expect(video).toHaveJSProperty("loop", true);
    await expect(video).toHaveAttribute("playsinline", "");
    await expect(video).toHaveJSProperty("controls", false);

    // Safari can refuse autoplay even for a muted video. Playback must still work
    // from a real keyboard gesture, and the control must remain in place.
    await expect(page.locator("[data-home-section='intro-media']")).toHaveAttribute(
      "data-test-autoplay-refused",
      "",
      { timeout: 15_000 },
    );
    await expect(video).toHaveJSProperty("paused", true);
    await page.getByRole("button", { name: "Play intro video" }).focus();
    await page.keyboard.press("Enter");

    const pause = page.getByRole("button", { name: "Pause intro video" });
    await expect(pause).toBeVisible();
    await expect(video).toHaveJSProperty("paused", false);

    await pause.focus();
    await page.keyboard.press("Enter");
    await expect(video).toHaveJSProperty("paused", true);
    const play = page.getByRole("button", { name: "Play intro video" });
    await expect(play).toHaveAttribute("aria-pressed", "false");

    await page.keyboard.press("Enter");
    await expect(video).toHaveJSProperty("paused", false);
  });
});
