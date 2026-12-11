# Structure contenu — home & projets

Structure Sheet / CSV alignée sur l’index maisonauge (un projet = header sticky + rangées médias).

## Google Sheet client

[Projet copie](https://docs.google.com/spreadsheets/d/1yLcbjm6QTVtzUvIui47mzSf6LQqLyRA6cmYQgnQAUTU/edit) — partage « tous les utilisateurs disposant du lien » (édition anonyme possible).

| Onglet | gid | Rôle |
|--------|-----|------|
| `Feuille 1` | `0` | Structure v1 (titre / service / résumé / texte) — legacy, conservée |
| `Projets v2` | `781421263` | **Source de vérité** — 19 colonnes ci-dessous, 4 projets |
| `Structure colonnes` | `1167553328` | Mode d’emploi des colonnes pour le client |

Export CSV public (sans connexion) :

```
https://docs.google.com/spreadsheets/d/1yLcbjm6QTVtzUvIui47mzSf6LQqLyRA6cmYQgnQAUTU/export?format=csv&gid=781421263
```

Miroir versionné dans le repo : `scripts/templates/projets-v2.csv` (identique à l’onglet `Projets v2` au 2026-09-21).

## Colonnes

| Colonne | Description |
|---------|-------------|
| `slug` | Identifiant URL (`fashion-show-massimo-dutti-ss25`) |
| `titre` | Titre projet |
| `catégorie` | Label court type « Identité — Print » |
| `services` | Liste séparée par virgules |
| `résumé` | Accroche |
| `texte` | Corps (paragraphes séparés par une ligne vide) |
| `cover` | URL ou chemin image couverture (ratio 2:3) |
| `row1_type` | `1` ou `2` (single \| pair) |
| `row1_media_a` | Média principal rangée 1 |
| `row1_media_b` | Second média si pair |
| `row1_legende` | Légende rangée 1 |
| `row2_type` | `1` ou `2` |
| `row2_media_a` | Média principal rangée 2 |
| `row2_media_b` | Second média si pair |
| `row2_legende` | Légende rangée 2 |
| `statut` | `réalisé` \| `axe` |
| `ordre` | Entier, 0-based |
| `client` | Nom client |
| `année` | Année |

## Mapping Sanity

| CSV | Sanity |
|-----|--------|
| `titre` / `slug` | `project.title` / `project.slug` |
| `catégorie` | `project.category` |
| `services` | `project.services[]` |
| `résumé` / `texte` | `project.summary` / `project.body` |
| `cover` | `project.coverImage` (requis pour l’index) |
| `rowN_*` | `project.homeRows[]` (`layout: single\|pair`, `media[]`, `caption`) |
| `statut` | `project.projectStatus` (`realized` \| `concept`) |
| `ordre` | `orderRank` |
| `client` / `année` | `project.client` / `project.year` |

## Home CMS

- `home.heroTitle`, `home.marqueeText`
- `home.sections[]` :
  - `homeIntroSection` → services (uppercase)
  - `homeManifestoSection` → box manifeste
  - `homeProjectIndexSection.projects[]` → **legacy**, caché. L’index public liste tous les projets publiés, triés par `orderRank` (« Projets (ordre) »)
  - `homeProjectIndexSection.rows` → **legacy**, caché, ignoré par l’index

## Vidéos

| Emplacement | Champ Sanity | Lecture |
|-------------|--------------|---------|
| Intro de la home | `homeIntroSection.media` (`kind: video`, un fichier MP4 ou WebM + poster) | Boucle muette, lancée une fois le média apparu |
| Cover projet | `project.coverVideo` (optionnel, remplace `coverImage` à l’affichage) | À la demande ; poster seul quand la cover est un lien |
| Rangées home | `project.homeRows[].media[]` : image ou `projectVideo` | À la demande |
| Galerie projet | `project.gallery[]` : image ou `projectVideo` | À la demande, sur place (hors visionneuse) |

Un `projectVideo` contient un MP4 (obligatoire), une variante WebM (optionnelle), un poster et une description.

- **Sanity ne convertit pas les vidéos.** Le fichier est diffusé tel qu’il est uploadé : exporter en MP4 H.264, 1080p maximum, « optimisé pour le web » (fast start), quelques Mo.
- **Toujours ajouter un poster.** Il s’affiche tout de suite, en plusieurs tailles selon l’écran, et reste en place si la vidéo ne peut pas être lue. Sans poster, le cadre reste vide jusqu’au lancement.
- `coverImage` reste nécessaire avec une cover vidéo : poster de repli et image de partage.
- Hors intro, aucune vidéo n’est téléchargée avant le clic sur lecture.

Prévisualisation sans contenu Sanity : `/dev/media` (serveur de dev uniquement).

## Footer (Home et About)

`siteSettings.footer` (« Paramètres du site → Footer (Home et About) ») : accroche, téléphone, e-mail. Tant que ce bloc est vide, le footer historique de la page About (`page.about.footer`) est repris sur les deux pages. Les autres pages gardent `footerText` / `footerLinks`.

## Seed

Depuis le miroir repo (défaut) :

```bash
pnpm seed
```

Depuis le Sheet client (onglet `Projets v2`) :

```bash
curl -sL "https://docs.google.com/spreadsheets/d/1yLcbjm6QTVtzUvIui47mzSf6LQqLyRA6cmYQgnQAUTU/export?format=csv&gid=781421263" -o /tmp/projets-v2.csv
CSV_PATH=/tmp/projets-v2.csv pnpm seed
```

Le seed fusionne les champs v2 sans écraser `coverImage` / `coverVideo` / `gallery` / `homeRows.media` déjà en CMS, ni le footer partagé. `pnpm import-images` remplace les images mais conserve les vidéos ajoutées dans le Studio. Colonnes v1 (`titre,service,résumé,texte`) restent lisibles. Les colonnes `cover` / `rowN_media_*` (liens) ne sont pas encore importées — prochain plan : téléchargement des assets + upload Sanity.

Attention CSV : toute valeur contenant une virgule doit être entre guillemets (Sheets le fait automatiquement à l’export).

`les-tailleurs` et `brussels-food-campus` sont dépubliés. Relancer `pnpm seed` avec le CSV actuel les republie.
