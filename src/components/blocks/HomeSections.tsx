import type {
  HomeIntroSection,
  HomeManifestoSection,
  HomeSection,
  ResolvedHomeProjectIndexSection,
} from "@/lib/sanity/fallback-data";
import { IntroTitle } from "@/components/intro/IntroTitle";
import { HomeIntro } from "@/components/home/HomeIntro";
import { SiteMarquee } from "@/components/home/SiteMarquee";
import { ServicesStatement } from "@/components/home/ServicesStatement";
import { HomeIntroMedia } from "@/components/home/HomeIntroMedia";
import { ManifestoBox } from "@/components/home/ManifestoBox";
import { ProjectIndex } from "@/components/home/ProjectIndex";

type HomeSectionsProps = {
  sections: HomeSection[];
  heroTitle: string;
  marqueeText: string;
  projectLinksEnabled: boolean;
};

function isResolvedProjectIndex(
  section: HomeSection,
): section is ResolvedHomeProjectIndexSection {
  return (
    section._type === "homeProjectIndexSection" && "resolvedProjects" in section
  );
}

export function HomeSections({
  sections,
  heroTitle,
  marqueeText,
  projectLinksEnabled,
}: HomeSectionsProps) {
  const intro = sections.find(
    (section): section is HomeIntroSection =>
      section._type === "homeIntroSection",
  );

  return (
    <>
      <HomeIntro>
        <div data-home-section="hero" className="home-intro-title container">
          <IntroTitle title={heroTitle} />
        </div>
        <HomeIntroMedia media={intro?.media} />
      </HomeIntro>
      {/* Doit suivre la scène d'intro : son apparition en dépend (sélecteur CSS `~`). */}
      <SiteMarquee text={marqueeText} />
      {sections.map((section) => {
        if (section._type === "homeIntroSection") {
          return section.text ? (
            <ServicesStatement key={section._key} text={section.text} />
          ) : null;
        }

        if (section._type === "homeManifestoSection") {
          const manifesto = section as HomeManifestoSection;
          if (!manifesto.text) return null;
          return <ManifestoBox key={section._key} text={manifesto.text} />;
        }

        if (
          section._type === "homeProjectIndexSection" &&
          isResolvedProjectIndex(section)
        ) {
          return (
            <ProjectIndex
              key={section._key}
              section={section}
              projectLinksEnabled={projectLinksEnabled}
            />
          );
        }

        return null;
      })}
    </>
  );
}
