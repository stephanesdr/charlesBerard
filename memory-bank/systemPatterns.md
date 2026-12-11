# System Patterns

## Architecture globale

```mermaid
flowchart TB
  subgraph frontend [Next.js App Router]
    Layout[layout.tsx + container]
    Home[HomeSections]
    Pages[projets / AboutPage / contact]
    Intro[IntroTitle + HomeIntro]
    Blocks[ProjectIndex sticky / ProjectDetail / PageContent]
    PT[CustomPortableText]
    Media[Media + MediaVideo + Lightbox]
    Header[AreaHeader GSAP]
    Lenis[SmoothScroll Lenis]
  end

  subgraph cms [Sanity]
    Studio[/studio embedded]
    Structure[structure + orderable list]
    Docs[project page home siteSettings]
  end

  subgraph data [Data layer]
    Fetch[fetch.ts + getHomePageData]
    Fallback[fallback-data.ts]
  end

  Home --> Fetch
  Pages --> Fetch
  Home --> Intro
  Pages --> Intro
  Home --> Lenis
  Fetch -->|env| SanityAPI[Sanity CDN/API]
  Fetch -->|sinon| Fallback
  Studio --> Docs
```

## Hiérarchie documentation (Memory Bank)

```mermaid
flowchart TD
    PB[projectbrief.md] --> PC[productContext.md]
    PB --> SP[systemPatterns.md]
    PB --> TC[techContext.md]
    PC --> AC[activeContext.md]
    SP --> AC
    TC --> AC
    AC --> PR[progress.md]
```

## Patterns frontend

### Layout Grilli (14 colonnes)

- `.layout-grid` : 94vw mobile, `repeat(14, 1fr)` + gap 20px ≥ 600px
- `.content-type-column` : cols 1–3, `font-label` (16px)
- `.content-column` : cols 3–15 desktop
- `.library-overview-1column` / `-2columns` : index projets
- `.project-index-wide` : span 2 cols en grille 2 col

### Typographie (Neue Montreal)

| Utility | Usage |
|---------|--------|
| `font-display` | Hero `h1` |
| `font-h2` | Titres projet, services |
| `font-body` | Manifeste, texte courant |
| `font-caption` | Légendes médias |
| `font-tag` | Catégories, nav, marquee |
| `font-m` / `font-label` | Pages projet / à-propos (legacy Grilli) |

### Home page builder

- `getHomePageData()` → `ensureHomeSections()` + `resolveHomeSections()`
- `home.projects[]` → blocs sticky ; `rows` / `items` legacy en fallback
- `project.homeRows[]` (`single` \| `pair`) ; synthèse depuis cover/gallery si vide
- Composants : `HomeIntro` (+ `IntroTitle`, `HomeIntroMedia`, `HomeIntroVideo`), `SiteMarquee`, `ServicesStatement`, `ManifestoBox`, `ProjectIndex`, `ProjectBlock`, `ProjectMediaRow`
- `PROJECT_LINKS_ENABLED` est lu côté serveur puis propagé jusqu’à `ProjectBlock`

### Navigation area-font

- `AreaHeader` : `buttonVariants` navPrimary / navSecondary
- État actif dérivé de `usePathname` avec `aria-current="page"`
- Scroll-hide GSAP
- Font 16px bold

### Intro (Home + About)

- `IntroTitle` (Server Component) : `h1` unique, lettres découpées sur le texte nettoyé de Stega
- Entrée en CSS dans `globals.css` : `.intro-char` (lettres), `.intro-title` (du centre du viewport vers le haut), `.home-intro-media` (ouverture du masque), `.intro-follow` (contenu About). L’état de repos est l’état par défaut : `animation: none` suffit pour le mouvement réduit ou une intro interrompue
- Géométrie en variables CSS (`--intro-title-top`, `--intro-clip-*`) : responsive sans calcul JS
- `HomeIntro` (client) : ScrollTrigger `scrub` anime `--intro-progress` 0 → 1 sur une section `200dvh` dont l’écran est `sticky`. Le masque `clip-path: inset()` du média passe du cadre centré au plein écran. Pose `data-intro-released` (fin de scène) et `data-intro-settled` (entrée sautée si l’on scrolle)
- Bandeau `SiteMarquee` : frère de la section d’intro, visible quand `data-intro-released` est posé (sélecteur `~`). Fixe, `z-[900]`, `mix-blend-mode: difference`
- Mouvement réduit et sans JS : scène à `100dvh` dans le flux, pas de sticky, bandeau visible
- About : `IntroTitle` seul, le contenu éditorial suit avec `.intro-follow`

### About éditoriale

- `AboutPage` reste Server Component et assemble le contenu structuré Sanity
- Grille desktop Figma : largeur 1352px, colonnes 482/656px, gutter 214px

### Thème clair / sombre

- Automatique : bloc `@media (prefers-color-scheme: dark)` dans `globals.css`, qui redéfinit les tokens (`surface`, `ink`, `ink-muted`, `accent-text`, `nav-*`, `marquee`) et les variables shadcn
- Portée : `:root:not(:has([data-studio-root]))` ; le layout du Studio pose `data-studio-root`
- `themeColor` clair/sombre dans `(site)/layout.tsx`
- Variante Tailwind `dark:` alignée sur la même media query

### Footer

- `(site)/layout.tsx` rend les deux footers côté serveur ; `SiteFooter` (client) choisit selon la route
- `/` et `/about` : `ContactFooter` (accroche + `tel:` / `mailto:`), contenu résolu par `getSiteFooter()` : `siteSettings.footer` → `page.about.footer` → défauts
- Autres routes : `Footer` (`footerText` / `footerLinks`)
- Home : espace de `--marquee-height` sous le footer pour le bandeau fixe

### Médias

- `Media` (Server Component) : image, vidéo ou placeholder dans le même cadre. Props clés : `item`, `sizes`, `fill`, `priority`, `lightbox`, `video="poster"`
- Images : `next/image` + loader global Sanity (`image-loader.ts`) ; `sizes` par emplacement ; dimensions lues dans la référence d’asset ; `object-position` depuis le hotspot ; tout est `lazy` sauf `priority`
- `MediaVideo` (client) : `onDemand` (rien n’est chargé avant le clic, puis contrôles natifs) ou `ambient` (boucle muette, lecture/pause, pause hors écran). Le poster reste dessous : il s’affiche avant la lecture et si elle échoue
- `Lightbox` : provider + bouton ; la visionneuse (JS + CSS) est chargée à la première ouverture
- Normalisation dans `src/lib/sanity/media.ts` (module pur) : tableaux mixtes, anciens éléments sans `_type`, vidéo sans fichier

### Portable Text / Animations

- Config modulaire portable-text
- `useRevealOnScroll` + orchestrator

## Patterns Sanity

| Type | Rôle |
|------|------|
| `project` | Portfolio + `orderRank` |
| `page` | À propos, Contact |
| `aboutContent` | Lignes du titre, sections Portable Text, conclusion, footer de repli |
| `projectVideo` | Vidéo de projet : MP4, WebM optionnel, poster, description |
| `siteFooter` | Footer partagé Home + About (accroche, téléphone, e-mail) |
| `home` | Singleton, `sections[]` page builder |
| `homeIntroSection` | Bloc services (uppercase) |
| `homeIntroMedia` | Image ou fichier vidéo + poster/alt pour l’intro |
| `homeManifestoSection` | Box manifeste |
| `homeProjectIndexSection` | Index sticky (`projects[]`, `rows` legacy) |
| `homeMediaRow` | Rangée médias d’un projet (images ou `projectVideo`) |
| `siteSettings` | Nav, footer partagé, footer des autres pages, SEO |

**Structure Studio** : Accueil → Paramètres → Projets (ordre) → autres types

## Conventions code

- `cn()` + Tailwind v4 utility-first
- `container` pour marges globales
- Rouge = `brand` / `primary`, pas `accent`
- Server Components par défaut ; client pour GSAP, lightbox, index animé

## Routes

| Route | Layout | Composant |
|-------|--------|-----------|
| `/` | `(site)` | `HomeSections` |
| `/projets/[slug]` | `(site)` | `ProjectDetail` |
| `/about` | `(site)` | `AboutPage` + `IntroTitle` |
| `/dev/media` | `(site)` | Démonstration des médias — dev uniquement, 404 en production |
| `/a-propos` | `(site)` | redirection permanente vers `/about` |
| `/contact` | `(site)` | `PageContent` |
| `/studio` | `studio` (h-dvh) | `NextStudio` |

**Route groups** : `(site)/layout.tsx` = `AreaHeader` + `main` + `SiteFooter` ; `studio/layout.tsx` = plein écran sans chrome site, marqué `data-studio-root`.

**Studio embedded** : `sanity.config.ts` → `basePath: "/studio"` aligné avec `app/studio/[[...tool]]/page.tsx`.
