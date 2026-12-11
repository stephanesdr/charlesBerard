# Product Context

## Pourquoi ce projet existe

Charles Berard a besoin d’un portfolio professionnel qui présente des projets institutionnels, mode et culturel avec le même niveau de finition que les livrables qu’il produit. Le site est le vecteur principal de crédibilité pour de nouvelles missions en direction graphique.

## Problèmes résolus

| Problème | Solution |
|----------|----------|
| Contenu dispersé (CSV, textes longs) | CMS Sanity + seed automatisé |
| Mise en page rigide | Grille 14 col éditoriale, labels CMS |
| Navigation trop « e-commerce » | Header area-font : boutons fixes HOME / ABOUT |
| Projets « axe » vs réalisés | Champ `projectStatus` : `realized` \| `concept` avec badge UI |
| Pas d’images finalisées | Placeholders gradient + lightbox prête pour assets |

## Utilisateurs

- **Visiteurs** — clients, institutions, studios : parcourir projets, lire contexte, contacter
- **Charles / éditeur** — ajouter projets, images, textes via Studio

## Expérience cible

- Lecture fluide, typo Neue Montreal (fallback Inter Tight), fond `surface` rose en clair, bleu nuit en sombre (suit le réglage du système)
- Home : le titre entre au centre puis monte, le média d’intro s’ouvre ; au scroll il s’étend jusqu’aux bords de la fenêtre, puis la page défile. Ensuite **index sticky par projet** (réf. maisonauge.com) — titre/catégorie/cover à gauche, rangées 1|2 médias à droite
- Bandeau défilant fixe en bas, au premier plan, en différence sur les médias qu’il traverse ; services uppercase, manifeste encadré
- About : même ouverture que la Home, sans média
- Footer commun Home + About : accroche et coordonnées dans un panneau violet translucide
- Médias de projet : images ou vidéos (lecture à la demande)
- Détail : colonne label (services), corps texte large, sidebar résumé, galerie cliquable
- Menu toujours accessible (fixed header, scroll-hide GSAP)
- Interface publique et URLs en anglais ; contenu éditorial CMS à traduire séparément
- Covers projet statiques par défaut ; liens activables par variable Vercel

## Contenu initial (4 projets)

1. Fashion Show Massimo Dutti SS25 — réalisé
2. Federal Innovation Award — réalisé
3. Les Tailleurs — réalisé
4. Brussels Food Campus — **axe** (non sélectionné mais travail abouti présenté)

## Pages éditoriales

- **About** (`/about`) — bio direction graphique, périmètre de travail
- **Contact** — email, localisation Bruxelles, types de missions
