import { test as base, expect } from "@playwright/test";

/**
 * `test` commun aux specs.
 *
 * 1. Les vidéos du CMS (fichiers Sanity, lourds et distants) sont remplacées par la vidéo
 *    de test locale, servie par `/dev/media/video` avec prise en charge de `Range`.
 *    Les tests ne dépendent ainsi ni du poids du média publié ni du réseau, et la lecture
 *    est vérifiable dans tous les moteurs.
 *
 * 2. WebKit + serveur de dev Next : le client de dev recharge la page quand il la croit
 *    servie depuis le cache, ce qu'il déduit de `transferSize === 0`. WebKit renvoie 0
 *    tant que le document n'est pas entièrement reçu ; sur la Home (longue à générer en
 *    dev), plusieurs pages en parallèle entrent alors dans une boucle de rechargement.
 *    On neutralise ce seul signal. Sans effet en production, où ce code n'existe pas.
 */
export const test = base.extend({
  // `provide` plutôt que `use` : la règle ESLint des hooks React prendrait `use()` pour un hook.
  page: async ({ page, baseURL, browserName }, provide) => {
    await page.route(
      /^https:\/\/cdn\.sanity\.io\/files\/.+\.(mp4|m4v|webm)(\?.*)?$/,
      async (route) => {
        const range = route.request().headers().range;
        const response = await page.request.fetch(
          `${baseURL}/dev/media/video`,
          { headers: range ? { range } : {} },
        );
        await route.fulfill({ response });
      },
    );

    if (browserName === "webkit") {
      await page.addInitScript(() => {
        const descriptor = Object.getOwnPropertyDescriptor(
          PerformanceResourceTiming.prototype,
          "transferSize",
        );
        const read = descriptor?.get;
        if (!read) return;

        Object.defineProperty(
          PerformanceNavigationTiming.prototype,
          "transferSize",
          {
            configurable: true,
            get(this: PerformanceNavigationTiming) {
              const size: unknown = read.call(this);
              return typeof size === "number" && size > 0 ? size : 1;
            },
          },
        );
      });
    }

    await provide(page);
  },
});

export { expect };
