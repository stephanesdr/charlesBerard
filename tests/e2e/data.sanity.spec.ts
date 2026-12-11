import { expect, test } from "@playwright/test";
import {
  emailHref,
  phoneHref,
  resolveSiteFooter,
} from "../../src/lib/sanity/footer";
import {
  imageDimensions,
  imageObjectPosition,
  introVideoSources,
  normalizeMediaItem,
  normalizeMediaList,
  projectCoverMedia,
  resolveVideoSources,
} from "../../src/lib/sanity/media";
import type {
  SanityImage,
  SanityVideo,
} from "../../src/lib/sanity/fallback-data";

/**
 * Normalisation des données Sanity, sans navigateur : contenu ancien (images seules,
 * footer About), champs manquants et nouvelles vidéos.
 */

const image: SanityImage = {
  _type: "image",
  _key: "a",
  alt: "Cover",
  asset: { _type: "reference", _ref: "image-abc-1600x2400-jpg" },
};

// Suffixe invisible ajouté par Sanity en preview (Stega). U+FEFF compte comme une espace.
const STEGA = "\u200b\u200c\u200d\ufeff\u200b\ufeff";

test.describe("sanity data normalisation", () => {
  // Fonctions pures, sans page : un seul projet suffit.
  test.beforeEach(({ browserName }, testInfo) => {
    test.skip(
      browserName !== "chromium" || testInfo.project.name !== "desktop",
      "Pure functions run once.",
    );
  });

  test("legacy image arrays are kept as they are", () => {
    const legacy = [
      image,
      { _key: "b", asset: { _ref: "image-def-800x600-png" }, alt: "No type" },
    ];

    const items = normalizeMediaList(legacy);
    expect(items.map((item) => item._type)).toEqual(["image", "image"]);
    expect(items.map((item) => item._key)).toEqual(["a", "b"]);
    expect(items[1]).toMatchObject({
      alt: "No type",
      asset: { _ref: "image-def-800x600-png" },
    });
  });

  test("mixed arrays keep order and drop unusable entries", () => {
    const items = normalizeMediaList([
      image,
      null,
      {
        _type: "projectVideo",
        _key: "v",
        alt: "Clip",
        sources: [null, { url: "https://cdn/x.mp4", mimeType: "video/mp4" }],
        poster: null,
      },
      { _type: "projectVideo", _key: "empty", sources: [null], poster: null },
      { _type: "image", _key: "no-asset" },
      "unexpected",
    ]);

    expect(items.map((item) => item._key)).toEqual(["a", "v"]);
    expect(items[1]).toEqual({
      _type: "projectVideo",
      _key: "v",
      alt: "Clip",
      sources: [{ url: "https://cdn/x.mp4", mimeType: "video/mp4" }],
      poster: null,
    });
    expect(normalizeMediaList(undefined)).toEqual([]);
    expect(normalizeMediaList({})).toEqual([]);
  });

  test("a video without file keeps its poster", () => {
    const item = normalizeMediaItem({
      _type: "projectVideo",
      sources: [null, null],
      poster: image,
    });
    expect(item).toMatchObject({ _type: "projectVideo", sources: [] });
    expect(item && "poster" in item ? item.poster?.asset?._ref : null).toBe(
      "image-abc-1600x2400-jpg",
    );
  });

  test("video sources come out WebM first, without duplicates or empty entries", () => {
    expect(
      resolveVideoSources([
        { url: "https://cdn/x.webm", mimeType: "video/webm" },
        null,
        { url: "", mimeType: "video/mp4" },
        { url: "https://cdn/x.mp4", mimeType: "video/mp4" },
        { url: "https://cdn/x.mp4", mimeType: "video/mp4" },
        { url: "https://cdn/y.mp4" },
      ]),
    ).toEqual([
      { url: "https://cdn/x.webm", type: "video/webm" },
      { url: "https://cdn/x.mp4", type: "video/mp4" },
      { url: "https://cdn/y.mp4" },
    ]);
    expect(resolveVideoSources(null)).toEqual([]);
  });

  test("the intro keeps its single uploaded file", () => {
    expect(
      introVideoSources({
        kind: "video",
        videoUrl: "https://cdn/intro.mp4",
        videoMimeType: "video/mp4",
      }),
    ).toEqual([{ url: "https://cdn/intro.mp4", type: "video/mp4" }]);
    // Contenu ancien : pas de type MIME connu.
    expect(
      introVideoSources({ kind: "video", videoUrl: "https://cdn/intro.mp4" }),
    ).toEqual([{ url: "https://cdn/intro.mp4" }]);
    expect(
      introVideoSources({ kind: "image", videoUrl: "https://cdn/intro.mp4" }),
    ).toEqual([]);
    expect(introVideoSources(null)).toEqual([]);
  });

  test("project cover: image by default, video with the image as fallback poster", () => {
    const video: SanityVideo = {
      _type: "projectVideo",
      sources: [{ url: "https://cdn/cover.mp4", mimeType: "video/mp4" }],
      poster: null,
    };
    const ownPoster: SanityImage = {
      _type: "image",
      asset: { _type: "reference", _ref: "image-poster-1920x1080-jpg" },
    };

    expect(projectCoverMedia({ coverImage: image })).toBe(image);
    expect(projectCoverMedia({})).toBeNull();
    expect(projectCoverMedia({ coverImage: image, coverVideo: null })).toBe(
      image,
    );
    expect(
      projectCoverMedia({ coverImage: image, coverVideo: video }),
    ).toMatchObject({ _type: "projectVideo", poster: image });
    expect(
      projectCoverMedia({
        coverImage: image,
        coverVideo: { ...video, poster: ownPoster },
      }),
    ).toMatchObject({ _type: "projectVideo", poster: ownPoster });
  });

  test("image dimensions come from the asset reference and follow the crop", () => {
    expect(imageDimensions(image)).toEqual({ width: 1600, height: 2400 });
    expect(
      imageDimensions({
        ...image,
        crop: { top: 0.25, bottom: 0.25, left: 0.1, right: 0.1 },
      }),
    ).toEqual({ width: 1280, height: 1200 });
    expect(imageDimensions({ _type: "image" })).toBeNull();
    expect(
      imageDimensions({
        _type: "image",
        asset: { _type: "reference", _ref: "image-unknown" },
      }),
    ).toBeNull();
  });

  test("the Studio hotspot becomes the focal point of cropped frames", () => {
    expect(imageObjectPosition(image)).toBeUndefined();
    expect(
      imageObjectPosition({ ...image, hotspot: { x: 0.25, y: 0.8 } }),
    ).toBe("25% 80%");
    expect(imageObjectPosition({ ...image, hotspot: { x: 1.4, y: -1 } })).toBe(
      "100% 0%",
    );
  });

  test("shared footer: site settings first, About footer as fallback, then defaults", () => {
    const defaults = { tagline: "Default", phone: "+32 1", email: "d@x.be" };
    const about = { tagline: "About", phone: "+32 2", email: "a@x.be" };

    // Transition : rien dans les paramètres du site, le footer About est repris.
    expect(resolveSiteFooter(null, about, defaults)).toEqual(about);
    expect(resolveSiteFooter({ tagline: "  ", phone: "" }, about, defaults)).toEqual(
      about,
    );
    expect(resolveSiteFooter(undefined, undefined, defaults)).toEqual(defaults);

    // Footer partagé renseigné : repris tel quel, sans compléter avec l'ancien.
    expect(
      resolveSiteFooter({ tagline: "Shared", email: "s@x.be" }, about, defaults),
    ).toEqual({ tagline: "Shared", phone: null, email: "s@x.be" });
  });

  test("footer values survive preview markers", () => {
    const tagline = `Hello${STEGA}`;
    const resolved = resolveSiteFooter({ tagline }, null, {});
    // Le texte d'origine est conservé pour le clic-pour-éditer…
    expect(resolved.tagline).toBe(tagline);
    // …et un champ qui ne contient que des marqueurs est vide.
    expect(resolveSiteFooter({ tagline: STEGA }, null, {})).toEqual({
      tagline: null,
      phone: null,
      email: null,
    });

    expect(phoneHref("+32 477 20 38 05")).toBe("tel:+32477203805");
    expect(phoneHref("on request")).toBeNull();
    expect(phoneHref(null)).toBeNull();
    expect(emailHref(" hello@charlesberard.com ")).toBe(
      "mailto:hello@charlesberard.com",
    );
    expect(emailHref("")).toBeNull();
  });
});
