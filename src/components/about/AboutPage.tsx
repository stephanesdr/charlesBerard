import { stegaClean } from "@sanity/client/stega";
import { CustomPortableText } from "@/components/portable-text/CustomPortableText";
import { IntroTitle } from "@/components/intro/IntroTitle";
import { getPageBySlug } from "@/lib/sanity/fetch";
import { cn } from "@/lib/utils";
import { AboutSection } from "./AboutSection";

const editorialWidth =
  "mx-auto w-[calc(100%-2rem)] max-w-[84.5rem] sm:w-[calc(100%-3rem)] lg:w-[calc(100%-4rem)]";

function aboutHeroLine(value: string | undefined, fallback: string): string {
  // Nettoyé avant `trim()` : celui-ci tronquerait les marqueurs Stega de la preview.
  const source = (value ? stegaClean(value).trim() : "") || fallback;
  return source.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
}

export async function AboutPage() {
  const page = await getPageBySlug("about");
  if (!page) return null;

  const content = page.about;
  if (!content) {
    return (
      <article className={`${editorialWidth} py-24`}>
        <h1 className="mb-10 text-4xl font-bold">{page.title}</h1>
        <CustomPortableText value={page.body} />
      </article>
    );
  }

  const title = [
    aboutHeroLine(content.heroLines[0], "CHARLES"),
    aboutHeroLine(content.heroLines[1], "BERARD"),
  ].join(" ");

  return (
    <article data-about-page>
      {/* Même ouverture que la Home, sans média : le titre entre au centre puis monte. */}
      <section
        data-about-hero
        className="container pt-[10dvh] pb-[clamp(4rem,12dvh,8rem)]"
      >
        <IntroTitle title={title} />
      </section>

      {/* Le contenu prend la place du média : il apparaît quand le titre a libéré le centre. */}
      <div className={cn(editorialWidth, "intro-follow")} data-about-editorial>
        <section aria-label="Introduction">
          <p className="m-0 text-[clamp(1.625rem,2.016vw,1.905rem)] leading-[1.2] tracking-[-0.01em]">
            {content.standfirst}
          </p>
          <p className="mt-[4.5rem] mb-0 text-sm leading-[1.25] font-medium tracking-[0.01em] uppercase">
            {content.clients}
          </p>
        </section>

        <div className="mt-[clamp(8rem,15.21vw,14.375rem)] space-y-[clamp(8rem,15.21vw,14.375rem)]">
          {content.sections.map((section) => (
            <AboutSection key={section._key} section={section} />
          ))}

          <p className="m-0 min-h-[4.5rem] whitespace-pre-line text-[clamp(1.625rem,2.016vw,1.905rem)] leading-[1.18] tracking-[-0.01em]">
            {content.closing}
          </p>
        </div>
      </div>
    </article>
  );
}
