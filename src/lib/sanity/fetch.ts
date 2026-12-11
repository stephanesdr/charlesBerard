import { sanityFetch } from "./live";
import { isSanityConfigured } from "./env";
import {
  fallbackAboutPage,
  fallbackContactPage,
  fallbackHome,
  fallbackProjects,
  fallbackSiteFooter,
  fallbackSiteSettings,
  type Home,
  type HomeMediaRow,
  type HomeSection,
  type MediaRowLayout,
  type Page,
  type Project,
  type ResolvedHomeProject,
  type ResolvedHomeProjectIndexSection,
  type ResolvedHomeProjectRow,
  type RowLayout,
  type SiteSettings,
} from "./fallback-data";
import { resolveSiteFooter, type SiteFooterContent } from "./footer";
import {
  isVideoItem,
  normalizeMediaItem,
  normalizeMediaList,
  projectCoverMedia,
} from "./media";

const imageProjection = `
  _type,
  _key,
  alt,
  hotspot,
  crop,
  asset,
  "lqip": asset->metadata.lqip
`;

// Vidéo `projectVideo` : WebM optionnel d'abord, puis le MP4 lu partout.
const videoFields = `
  "sources": [
    videoWebm.asset->{ url, mimeType },
    video.asset->{ url, mimeType }
  ],
  poster{ ${imageProjection} }
`;

const videoProjection = `
  _type,
  _key,
  alt,
  ${videoFields}
`;

// Élément d'un tableau mixte : image historique ou vidéo.
const mediaItemProjection = `
  ${imageProjection},
  _type == "projectVideo" => { ${videoFields} }
`;

const projectListFields = `
  _id,
  title,
  "slug": slug.current,
  projectStatus,
  category,
  client,
  year,
  services,
  summary,
  coverImage{ ${imageProjection} },
  coverVideo{ ${videoProjection} },
  gallery[]{ ${mediaItemProjection} },
  homeRows[]{
    _key,
    layout,
    caption,
    media[]{ ${mediaItemProjection} }
  },
  seo{
    title,
    description,
    ogImage{ ${imageProjection} }
  }
`;

const projectFields = `
  _id,
  title,
  "slug": slug.current,
  category,
  client,
  year,
  services,
  summary,
  body,
  coverImage{ ${imageProjection} },
  coverVideo{ ${videoProjection} },
  homeRows[]{
    _key,
    layout,
    caption,
    media[]{ ${mediaItemProjection} }
  },
  gallery[]{ ${mediaItemProjection} },
  projectStatus,
  orderRank,
  order,
  seo{
    title,
    description,
    ogImage{ ${imageProjection} }
  }
`;

/**
 * Aligne un projet venu de Sanity sur les types du front : tableaux mixtes
 * image / vidéo filtrés, anciens contenus (images seules) conservés tels quels.
 */
function normalizeProject(project: Project): Project {
  const coverVideo = normalizeMediaItem(project.coverVideo);

  return {
    ...project,
    coverVideo: isVideoItem(coverVideo) ? coverVideo : null,
    gallery: normalizeMediaList(project.gallery),
    homeRows: project.homeRows?.map((row) => ({
      ...row,
      media: normalizeMediaList(row.media),
    })),
  };
}

export async function getProjects(): Promise<Project[]> {
  if (!isSanityConfigured) return fallbackProjects;

  try {
    const { data: projects } = await sanityFetch({
      query: `*[_type == "project"] | order(orderRank asc, order asc, _createdAt desc) { ${projectFields} }`,
    });
    const list = projects as Project[] | null;
    return list?.length ? list.map(normalizeProject) : fallbackProjects;
  } catch {
    return fallbackProjects;
  }
}

export async function getProjectBySlug(slug: string): Promise<Project | null> {
  if (!isSanityConfigured) {
    return fallbackProjects.find((p) => p.slug === slug) ?? null;
  }

  try {
    const { data: project } = await sanityFetch({
      query: `*[_type == "project" && slug.current == $slug][0] { ${projectFields} }`,
      params: { slug },
    });
    const doc = project as Project | null;
    return doc
      ? normalizeProject(doc)
      : (fallbackProjects.find((p) => p.slug === slug) ?? null);
  } catch {
    return fallbackProjects.find((p) => p.slug === slug) ?? null;
  }
}

export async function getSiteSettings(
  options?: { stega?: boolean },
): Promise<SiteSettings> {
  if (!isSanityConfigured) return fallbackSiteSettings;

  try {
    const { data: settings } = await sanityFetch({
      query: `*[_type == "siteSettings"][0] {
        siteTitle,
        headerNavigation,
        footer{ tagline, phone, email },
        "aboutFooter": *[_type == "page" && slug.current == "about"][0].about.footer{ tagline, phone, email },
        footerText,
        footerLinks,
        seo
      }`,
      stega: options?.stega ?? false,
    });
    return (settings as SiteSettings | null) ?? fallbackSiteSettings;
  } catch {
    return fallbackSiteSettings;
  }
}

/**
 * Footer partagé Home + About : « Paramètres du site → Footer », sinon le footer
 * historique de la page About, sinon les valeurs par défaut.
 */
export function getSiteFooter(settings: SiteSettings): SiteFooterContent {
  return resolveSiteFooter(
    settings.footer,
    settings.aboutFooter,
    fallbackSiteFooter,
  );
}

const homeQuery = `*[_type == "home"][0] {
  title,
  heroTitle,
  marqueeText,
  sections[]{
    _type,
    _key,
    label,
    text,
    media{
      kind,
      alt,
      image{ ${imageProjection} },
      poster{ ${imageProjection} },
      "videoUrl": video.asset->url,
      "videoMimeType": video.asset->mimeType
    },
    "projects": projects[]->{ ${projectListFields} },
    rows[]{
      _key,
      layout,
      "projects": projects[]->{ ${projectListFields} }
    },
    columnLayout,
    projectSource,
    showSidebar,
    sidebarLink,
    items[]{
      listSpan,
      project->{ ${projectListFields} }
    }
  },
  seo
}`;

export async function getHome(): Promise<Home> {
  if (!isSanityConfigured) return fallbackHome;

  try {
    const { data: home } = await sanityFetch({
      query: homeQuery,
    });
    return (home as Home | null) ?? fallbackHome;
  } catch {
    return fallbackHome;
  }
}

function normalizeMediaRow(
  row: HomeMediaRow,
  fallbackKey: string,
): HomeMediaRow {
  const layout: MediaRowLayout = row.layout === "pair" ? "pair" : "single";
  const media = normalizeMediaList(row.media);
  return {
    _key: row._key || fallbackKey,
    layout,
    media: layout === "pair" ? media.slice(0, 2) : media.slice(0, 1),
    caption: row.caption ?? null,
  };
}

export function synthesizeHomeRows(
  project: Project,
  index: number,
): HomeMediaRow[] {
  if (project.homeRows?.length) {
    return project.homeRows.map((row, rowIndex) =>
      normalizeMediaRow(row, `${project._id}-row-${rowIndex}`),
    );
  }

  const startWithSingle = index % 2 === 0;
  const coverItem = projectCoverMedia(project);
  const cover = coverItem ? [coverItem] : [];
  const gallery = normalizeMediaList(project.gallery).slice(0, 2);
  const caption = project.summary ?? null;

  return startWithSingle
    ? [
        {
          _key: `${project._id}-r1`,
          layout: "single",
          media: cover,
          caption,
        },
        {
          _key: `${project._id}-r2`,
          layout: "pair",
          media: gallery,
          caption: null,
        },
      ]
    : [
        {
          _key: `${project._id}-r1`,
          layout: "pair",
          media: gallery,
          caption: null,
        },
        {
          _key: `${project._id}-r2`,
          layout: "single",
          media: cover,
          caption,
        },
      ];
}

function uniqueProjects(projects: Project[]): Project[] {
  const seen = new Set<string>();
  return projects.filter((project) => {
    if (!project?._id || seen.has(project._id)) return false;
    seen.add(project._id);
    return true;
  });
}

function compareProjectOrder(a: Project, b: Project): number {
  const leftRank = a.orderRank ?? "\uffff";
  const rightRank = b.orderRank ?? "\uffff";
  if (leftRank < rightRank) return -1;
  if (leftRank > rightRank) return 1;

  const leftOrder = a.order ?? Number.MAX_SAFE_INTEGER;
  const rightOrder = b.order ?? Number.MAX_SAFE_INTEGER;
  if (leftOrder !== rightOrder) return leftOrder - rightOrder;

  return 0;
}

export function resolveHomeSections(
  sections: HomeSection[] | undefined,
  allProjects: Project[],
): HomeSection[] {
  if (!sections?.length) return [];

  return sections.map((section) => {
    if (section._type !== "homeProjectIndexSection") return section;

    const orderedProjects = uniqueProjects(allProjects).sort(compareProjectOrder);
    const resolvedRows: ResolvedHomeProjectRow[] = orderedProjects.map(
      (project) => ({
        _key: project._id,
        layout: "single" as RowLayout,
        projects: [project],
      }),
    );

    const resolvedProjects: ResolvedHomeProject[] = orderedProjects.map(
      (project, index) => ({
        project,
        rows: synthesizeHomeRows(project, index),
      }),
    );

    return {
      ...section,
      resolvedRows,
      resolvedProjects,
    } satisfies ResolvedHomeProjectIndexSection;
  });
}

function ensureHomeSections(sections: HomeSection[]): HomeSection[] {
  const next = [...sections];

  if (!next.some((section) => section._type === "homeIntroSection")) {
    const intro = fallbackHome.sections?.find(
      (section) => section._type === "homeIntroSection",
    );
    if (intro) next.unshift(intro);
  }

  if (!next.some((section) => section._type === "homeManifestoSection")) {
    const manifesto = fallbackHome.sections?.find(
      (section) => section._type === "homeManifestoSection",
    );
    const index = next.findIndex(
      (section) => section._type === "homeProjectIndexSection",
    );
    if (manifesto) {
      next.splice(index === -1 ? next.length : index, 0, manifesto);
    }
  }

  return next;
}

export async function getHomePageData(): Promise<{
  home: Home;
  sections: HomeSection[];
}> {
  const [home, projects] = await Promise.all([getHome(), getProjects()]);
  const rawSections =
    home.sections?.length ? home.sections : fallbackHome.sections ?? [];
  const sections = resolveHomeSections(
    ensureHomeSections(rawSections),
    projects,
  );
  return { home, sections };
}

export async function getPageBySlug(slug: string): Promise<Page | null> {
  if (!isSanityConfigured) {
    if (slug === "about") return fallbackAboutPage;
    if (slug === "contact") return fallbackContactPage;
    return null;
  }

  try {
    const { data: page } = await sanityFetch({
      query: `*[_type == "page" && slug.current == $slug][0] {
        title,
        "slug": slug.current,
        intro,
        body,
        about{
          heroLines,
          standfirst,
          clients,
          sections[]{
            _key,
            title,
            body
          },
          manifesto,
          closing,
          footer
        },
        seo
      }`,
      params: { slug },
    });
    const doc = page as Page | null;
    if (doc) return doc;
    if (slug === "about") return fallbackAboutPage;
    if (slug === "contact") return fallbackContactPage;
    return null;
  } catch {
    if (slug === "about") return fallbackAboutPage;
    if (slug === "contact") return fallbackContactPage;
    return null;
  }
}
