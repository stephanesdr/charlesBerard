import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Media, MediaGallery } from "@/components/media/Media";
import { ProjectMediaRow } from "@/components/home/ProjectMediaRow";
import type {
  HomeMediaRow,
  MediaItem,
  SanityImage,
  SanityVideo,
} from "@/lib/sanity/fallback-data";
import { normalizeMediaList } from "@/lib/sanity/media";

export const metadata: Metadata = {
  title: "Media fixtures",
  robots: { index: false, follow: false },
};

const VIDEO = "/dev/media/video";
const MISSING = "/dev/media/video?file=missing";

// Images réelles du projet Sanity : portrait 2:3 et paysage.
const portrait: SanityImage = {
  _type: "image",
  _key: "portrait",
  alt: "Portrait fixture",
  asset: {
    _type: "reference",
    _ref: "image-27bfeb80161f5e404c610fb9e94a227e3341bf07-1600x2400-png",
  },
};

const poster: SanityImage = {
  _type: "image",
  asset: {
    _type: "reference",
    _ref: "image-bc3e4bdae8d08469741ed975c1245109185c330d-1600x2400-jpg",
  },
};

const playable: SanityVideo = {
  _type: "projectVideo",
  _key: "playable",
  alt: "Playable fixture",
  sources: [{ url: VIDEO, mimeType: "video/mp4" }],
  poster,
};

// La variante WebM est introuvable : le navigateur doit retomber sur le MP4.
const webmThenMp4: SanityVideo = {
  _type: "projectVideo",
  _key: "fallback-source",
  alt: "Source fallback fixture",
  sources: [
    { url: `${MISSING}&as=webm`, mimeType: "video/webm" },
    { url: VIDEO, mimeType: "video/mp4" },
  ],
  poster,
};

const broken: SanityVideo = {
  _type: "projectVideo",
  _key: "broken",
  alt: "Broken fixture",
  sources: [{ url: MISSING, mimeType: "video/mp4" }],
  poster,
};

const brokenWithoutPoster: SanityVideo = {
  _type: "projectVideo",
  _key: "broken-no-poster",
  alt: "Broken fixture without poster",
  sources: [{ url: `${MISSING}&poster=none`, mimeType: "video/mp4" }],
  poster: null,
};

const posterOnly: SanityVideo = {
  _type: "projectVideo",
  _key: "poster-only",
  alt: "Video without file fixture",
  sources: [],
  poster,
};

// Tableau tel que Sanity peut le renvoyer : ancienne image sans `_type`,
// vidéo sans fichier ni poster, entrée vide.
const rawGallery: unknown[] = [
  portrait,
  playable,
  { _key: "legacy", asset: portrait.asset, alt: "Legacy image fixture" },
  { _type: "projectVideo", _key: "empty", sources: [null], poster: null },
  null,
];

const mixedRow: HomeMediaRow = {
  _key: "mixed-row",
  layout: "pair",
  media: [playable, portrait],
  caption: "Rangée mixte vidéo + image.",
};

function Case({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section data-fixture={id} className="flex flex-col gap-3">
      <h2 className="m-0 font-tag font-bold uppercase">{title}</h2>
      {children}
    </section>
  );
}

function Frame({ item, ...props }: { item: MediaItem | null; video?: "poster" }) {
  return (
    <div className="relative w-full max-w-[20rem] overflow-hidden" style={{ aspectRatio: "16 / 9" }}>
      <Media
        item={item}
        fill
        sizes="20rem"
        placeholderLabel="Fixture"
        {...props}
      />
    </div>
  );
}

/**
 * Page de démonstration des médias (images, vidéos, replis).
 * Sert de support aux tests Playwright et de prévisualisation sans contenu Sanity.
 * Développement uniquement.
 */
export default function MediaFixturesPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <div className="container flex flex-col gap-16 py-16">
      <h1 className="m-0 font-h2 uppercase">Media fixtures</h1>

      <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
        <Case id="video" title="Vidéo avec poster">
          <Frame item={playable} />
        </Case>
        <Case id="video-source-fallback" title="WebM introuvable, MP4 lu">
          <Frame item={webmThenMp4} />
        </Case>
        <Case id="video-broken" title="Lecture impossible : poster">
          <Frame item={broken} />
        </Case>
        <Case id="video-broken-no-poster" title="Lecture impossible, sans poster">
          <Frame item={brokenWithoutPoster} />
        </Case>
        <Case id="video-poster-only" title="Vidéo sans fichier">
          <Frame item={posterOnly} />
        </Case>
        <Case id="video-in-link" title="Cover vidéo dans un lien">
          <Link href="/" aria-label="Fixture link" className="block">
            <Frame item={playable} video="poster" />
          </Link>
        </Case>
        <Case id="image" title="Image, dimensions réservées">
          <div className="w-full max-w-[20rem]">
            <Media item={portrait} sizes="20rem" />
          </div>
        </Case>
        <Case id="empty" title="Aucun média">
          <Frame item={null} />
        </Case>
        <Case id="image-priority" title="Image prioritaire (poster d’intro)">
          <div
            className="relative w-full max-w-[20rem] overflow-hidden"
            style={{ aspectRatio: "16 / 9" }}
          >
            <Media item={poster} alt="" fill priority sizes="100vw" />
          </div>
        </Case>
      </div>

      <Case id="row" title="Rangée home mixte">
        <ProjectMediaRow row={mixedRow} projectTitle="Fixture project" />
      </Case>

      <Case id="gallery" title="Galerie mixte (contenu ancien inclus)">
        <MediaGallery
          items={normalizeMediaList(rawGallery)}
          title="Fixture gallery"
        />
      </Case>
    </div>
  );
}
