# Active Context

> Fichier le plus volatile — mettre à jour après chaque session significative.

## Focus actuel

Intro Home + About refaite (réf. maisonauge), thème sombre automatique et footer partagé d’après Figma, vidéos uploadables dans les médias de projet. Reste côté contenu : ajouter un poster à la vidéo d’intro et la ré-exporter plus légère.

## Travail récent

- **Intro Home** : `HomeIntro` (section 200dvh, écran sticky). Entrée en CSS (`.intro-char`, `.intro-title`, `.home-intro-media` dans `globals.css`) : lettres au centre, montée du titre, ouverture du média. Cadre initial **3∶2 centré** (`--intro-clip-span`). Le scroll pilote `--intro-progress` via ScrollTrigger (scrub) : le masque `clip-path` passe du cadre centré au plein écran, puis la scène se libère. Scroll natif, jamais verrouillé
- **Services** : `py-section-sm` (10dvh) à toutes les largeurs, pour détacher le texte du média d’intro
- **Bandeau** : `SiteMarquee` sans JS, fixe `z-[900]`, `mix-blend-mode: difference`, couleur `--color-marquee`. Masqué pendant l’intro, visible dès `data-intro-released`, puis jusqu’en bas de page
- **About** : hero Three.js supprimé (`three` désinstallé). Même `IntroTitle` que la Home, sans média ; le contenu éditorial apparaît après la montée (`.intro-follow`)
- **Thème sombre** : automatique via `prefers-color-scheme`, tokens Figma `#080022` / `#8B9EB9` / `#2EC864` / `#8537F91A`. Exclu du Studio par `[data-studio-root]`
- **Footer partagé** : `ContactFooter` rendu par le layout sur `/` et `/about`. Contenu `siteSettings.footer`, repli sur `page.about.footer` puis valeurs par défaut
- **Vidéos** : type Sanity `projectVideo` (MP4 + WebM optionnel + poster + description) pour `project.coverVideo`, `homeRows[].media[]`, `gallery[]`. Lecteur `MediaVideo` : à la demande pour les projets, boucle muette pour l’intro
- **Images** : loader `next/image` global vers le CDN Sanity (`src/lib/sanity/image-loader.ts`), `sizes` par emplacement, dimensions réelles réservées, point focal du hotspot. Seul le média d’intro est prioritaire
- **Tests** : 119 tests verts sur desktop, mobile et WebKit. Page de démonstration `/dev/media` (dev uniquement)
- **Médias home** : plus de scale 1.2 → 1 au scroll dans `ProjectMediaRow`
- **Dépublier** : `les-tailleurs` et `brussels-food-campus` (brouillons conservés). `pnpm seed` avec le CSV actuel les republie
- **Cache** : `sanityFetch` fige le HTML (`revalidate: false`). La prod du 20 oct. 2026 ne reflète pas le Sanity publié tant qu’elle n’est pas redéployée. Le cache Next local (`.next/cache`) doit être vidé pour relire le CMS
- **About Figma** : grille éditoriale 1352px, colonnes 482/656px, rythme 230px, typographies/sections/footer dédiés et responsive mobile
- **About Sanity** : objet structuré (`heroLines`, standfirst, clients, sections Portable Text, conclusion, footer de repli). Le manifeste reste en base, il n’est plus affiché
- **Navigation active** : état violet dérivé de `usePathname`, lien inactif vert et `aria-current="page"`
- **Intro media Sanity** : `homeIntroMedia` image ou vidéo MP4/WebM, poster/alt, autoplay silencieux hors reduced-motion et bouton play/pause accessible
- **Navigation anglaise** : HOME / ABOUT, route canonique `/about`, redirection permanente `/a-propos`, document Sanity migré et publié
- **Feature flag** : `PROJECT_LINKS_ENABLED=false` par défaut et configuré sur Vercel (production/preview/development) ; cover statique sans faux lien quand désactivé
- **Grille home** : conteneur global 90rem, espace sticky/content > 100px, captions 14px, row gap 20dvh / stagger 8dvh
- **Index home sticky** : `ProjectIndex` / `ProjectBlock` — colonne gauche sticky, rangées `single` (1.65:1) et `pair` (0.77) + légendes
- **Lenis + GSAP** : smooth scroll sans `overflow:hidden` html/body ; `scrollerProxy`. Pas de zoom scrub sur les médias de l’index
- **Tokens Figma** : `surface` `#fef5f9`, `ink` `#212a37`, `accent-violet` `#8537f9`, `accent-green` `#2ec864`, `violet-10`
- **Typo** : stack `"Neue Montreal"` + Inter Tight (fallback tant que `.woff2` absents dans `src/fonts/`)
- **Studio index** : preview « Ordre : Projets (ordre) ». `sidebarLink` retiré du brouillon et de la section index publiée (elle manquait sur `home` publié, recopié sans le lien)
- **Sanity** : `project.category`, `homeRows[]` (`homeMediaRow`), ordre public = `orderRank` ; `home.projects[]` et `rows` legacy ignorés
- **Figma** : Home 3 renommé (00–06), collections `color/space/radius/type`, styles Display/H2/Body/Caption/Tag, grille 12 col, composants Caption/Marquee/MediaRow/ProjectHeader
- **Google Sheet client mis à jour** : onglets `Projets v2` (gid `781421263`, 19 colonnes, 4 projets) + `Structure colonnes` ; `Feuille 1` legacy conservée. Export CSV public → `pnpm seed` (vérifié 0 diff avec le miroir repo)
- Seed CSV v2 : `scripts/templates/projets-v2.csv` (miroir du Sheet)

## Décisions actives

| Décision | Raison |
|----------|--------|
| Référence index = maisonauge sticky | Lisibilité par bloc projet, rythme 1\|2 médias |
| PP Neue Montreal (Inter Tight fallback) | Alignement Figma + référence |
| `homeRows` par projet, plus `homeProjectRow` 1\|2 projets | Un projet = un bloc sticky |
| Index = tous les projets publiés, tri `orderRank` | « Projets (ordre) » est la seule liste |
| `brand` rouge secondaire | Accents Figma violet/vert pour la nav |
| Pas de overflow hidden html/body | A11y / scroll natif (point faible maisonauge) |
| `h1` unique + `h2` projets | SEO / lecteurs d’écran vs split spans |
| `basePath: "/studio"` obligatoire | Next.js embedded Studio |
| Fallback data si pas d’env | Build Vercel / CI sans secrets |
| UI/URLs publiques en anglais | Un seul langage public, sans couche i18n |
| Dark mode automatique, sans bascule | Suit le système dès le premier paint, en CSS seul |
| Entrée de l’intro en CSS, scroll en GSAP | Démarre au premier paint sans attendre l’hydratation |
| Vidéos projet à la demande | Aucun octet vidéo téléchargé avant le clic |
| Footer partagé dans `siteSettings` | Un seul contenu pour Home et About |

## Prochaines étapes suggérées

1. Vidéo d’intro dans Sanity : ajouter un poster et ré-exporter le fichier (15 Mo, index en fin de fichier) en MP4 « fast start » plus léger
2. Remplir « Paramètres du site → Footer (Home et About) » pour ne plus dépendre du footer About
3. Traduire les contenus éditoriaux CMS encore en français
4. Déposer `.woff2` Neue Montreal dans `src/fonts/` et basculer `next/font/local`
5. Activer `PROJECT_LINKS_ENABLED=true` quand les pages projet seront prêtes
6. Domaine custom

## Patterns à respecter

- Lire `memory-bank/` avant tâches non triviales
- Après changements architecture : `activeContext.md` + `progress.md`
- Ne pas committer `.env.local` ni tokens
- Home : `font-display`, `font-h2`, `font-body`, `font-caption`, `font-tag`
- Index : `data-project-block` / `data-media-row`
- Couleurs : passer par les tokens (`surface`, `ink`, `ink-muted`, `accent-text`, `nav-*`), jamais de hex en dur, pour rester valable en sombre
- Texte Sanity découpé ou testé : `stegaClean` d’abord (`trim()` et `split(/\s+/)` cassent les marqueurs Stega)
- Médias : `<Media item sizes>` ; `priority` uniquement pour l’image LCP
- Nouveaux projets sans `orderRank` : `pnpm patch-order-rank` après import bulk

## Fichiers sensibles

- `.env.local` — tokens Sanity
- CSV gabarit : `scripts/templates/projets-v2.csv`
- Google Sheet client : `1yLcbjm6QTVtzUvIui47mzSf6LQqLyRA6cmYQgnQAUTU` (édition anonyme — ne pas écraser `Feuille 1`)
