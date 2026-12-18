# Progress

## Statut global

**Home + About livrées** — intro animée commune, thème sombre automatique, footer partagé et vidéos de projet.

| Zone | Statut |
|------|--------|
| Repo GitHub | 🔄 push `main` après commits de session |
| Vercel production | ✅ https://charles-berard.vercel.app |
| Sanity projet | ✅ `x4xhmesz` / `production` |
| Seed contenu | ✅ CSV v2 + `homeRows` / `projects[]` / manifeste |
| Google Sheet client | ✅ Onglets `Projets v2` + `Structure colonnes` — export CSV → seed OK |
| Home index sticky | ✅ `ProjectIndex` + rangées médias 1\|2 |
| Playwright e2e | ✅ desktop 1440 + mobile 390 + WebKit 1440 — 119 tests |
| Intro Home / About | ✅ entrée CSS, cadre 3∶2 centré, masque au scroll, bandeau fixe en difference |
| Thème sombre | ✅ automatique (`prefers-color-scheme`), hors Studio |
| Footer partagé | ✅ `siteSettings.footer`, repli footer About |
| Vidéos projet | ✅ `projectVideo` : cover, rangées, galerie |
| Tokens + Neue Montreal stack | ✅ fallback Inter Tight |
| Figma Home 3 | ✅ nommage, variables, grille 12, composants |
| Feedback Figma homepage | ✅ composition first viewport, marquee fade/stacking, intro media, marges, gutter, captions, rythme vertical |
| Navigation anglaise | ✅ HOME / ABOUT + `/about` canonique |
| About Figma | ✅ grille 1352px, contenu structuré, titre d’intro commun |
| Liens projet | ✅ `PROJECT_LINKS_ENABLED=false` sur Vercel + fallback local |
| Memory bank | ✅ À jour |

## Ce qui fonctionne

- Home : scène d’intro (titre au centre → montée → média 3∶2 centré qui s’ouvre au scroll jusqu’au plein écran), bandeau fixe, services détachés du média, manifeste, index sticky
- Thème clair / sombre selon le système ; footer partagé Home + About éditable dans Sanity
- Vidéos : intro en boucle muette ; cover, rangées et galerie de projet à la demande, avec poster de repli
- Index : colonne gauche sticky (titre `h2`, catégorie, cover 2:3), rangées single/pair + légende, ordre `orderRank`
- Intro : portrait 2/3 du viewport sous 600px ; bouton lecture au survol, au focus, ou toujours si pas de hover
- Les Tailleurs et Brussels Food Campus dépubliés (brouillons Studio). `pnpm seed` les republie
- Lenis + GSAP ScrollTrigger (split chars/mots, reduced-motion). Zoom scrub des médias d’index retiré
- Détail projet : Portable Text, badge Axe, galerie lightbox
- About `/about` : contenu Sanity structuré, même titre d’intro que la Home (sans WebGL), sections éditoriales sans manifeste ; `/a-propos` redirige vers `/about`
- Header pills violet/vert actives via pathname + `aria-current`
- Studio embedded `/studio`
- `pnpm build` + `pnpm lint` + 119 tests Playwright (desktop, mobile, WebKit)
- Fallback si Sanity env absent ; manifesto injecté si absent du CMS

## En cours / partiel

- Fichiers `.woff2` Neue Montreal à fournir (`src/fonts/README.md`)
- Vidéo d’intro Sanity : 15 Mo, sans poster, index en fin de fichier — première image à ~3,9 s sur mobile bridé
- `siteSettings.footer` vide : le footer About sert de repli
- `sanity schema deploy` CLI (SIGABRT local)

## À faire (backlog)

- [ ] Client : liens `cover` / `rowN_media_*` dans le Sheet `Projets v2`
- [ ] Seed assets : télécharger les liens Sheet → upload Sanity (`coverImage`, `homeRows.media`)
- [ ] Nettoyer le brouillon `drafts.project-fashion-show-massimo-dutti-ss25` (juin, pré-v2)
- [ ] `next/font/local` une fois les woff2 fournis
- [ ] Visual Editing / `defineLive`
- [ ] TypeGen (`pnpm typegen`)
- [ ] Pages projet dans le même langage visuel
- [ ] Traduire les contenus éditoriaux CMS encore en français
- [ ] Poster + ré-export de la vidéo d’intro
- [ ] Domaine custom
- [ ] Preview env vars sur Vercel

## Problèmes connus

| Issue | Impact | Mitigation |
|-------|--------|------------|
| Schema deploy CLI SIGABRT | Schéma cloud via CLI | Studio schémas locaux |
| Pas de woff2 Neue Montreal | Fallback Inter Tight | `src/fonts/` + `next/font/local` |
| Pas d’images CMS | Placeholders | Upload Studio |
| Tokens local only | Seed / write local | sanity.io/manage |
| Sticky + overflow iOS | Safari | wrapper sans overflow hidden |
| `sanityFetch` `revalidate: false` | Prod figée au build du 20 oct. 2026 | Redéployer pour prendre le Sanity publié. Vider `.next/cache` en local |
| Hydration mismatch dev | Warning console | `suppressHydrationWarning` |
| WebKit + `next dev` : rechargements en boucle sous charge | Tests WebKit uniquement | Neutralisé dans `tests/e2e/fixtures.ts` ; absent en production |
| `generateStaticParams` des projets retombe sur les 4 slugs de repli au build | Autres pages projet rendues à la demande | À corriger avec l’activation des liens projet |

## Historique milestones

| Date | Milestone |
|------|-----------|
| 2026-06-16 | Scaffold Next.js + Tailwind v4 |
| 2026-06-16 | Push GitHub + deploy Vercel |
| 2026-06-16 | Sanity MCP + seed.mjs |
| 2026-06-16 | Memory bank |
| 2026-06-16 | Home page builder + orderable + shadcn |
| 2026-06-16 | Space Mono + échelle typo Grilli |
| 2026-06-16 | Route groups `(site)` / `studio` |
| 2026-06-16 | Fix `basePath` Studio + patch orderRank |
| 2026-06-21 | Transposition homepage maisonauge + Playwright + Figma tokens |
| 2026-10-15 | About Figma + contenu Sanity structuré + hero shader Three.js |
| 2026-12-11 | Intro Home/About, thème sombre auto, footer partagé, vidéos projet, loader images Sanity |

## Évolution des décisions

- **Framework** : Next.js (vs TanStack Start)
- **Menu** : area-font (vs blazetype)
- **Index home** : sticky maisonauge (plus liste typo Grilli)
- **Font** : Neue Montreal (Inter Tight fallback) vs Space Mono
- **Palette** : surface/ink/violet/green (rouge `brand` secondaire)
- **Studio mount** : `basePath: "/studio"` requis pour embedded Next.js
