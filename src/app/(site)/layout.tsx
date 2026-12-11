import type { Viewport } from "next";
import { AreaHeader } from "@/components/layout/AreaHeader";
import { ContactFooter } from "@/components/layout/ContactFooter";
import { Footer } from "@/components/layout/Footer";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { AnimationOrchestratorProvider } from "@/lib/animation/orchestrator";
import { getSiteFooter, getSiteSettings } from "@/lib/sanity/fetch";

// Couleur de l'interface du navigateur, alignée sur le thème clair ou sombre du site.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fef5f9" },
    { media: "(prefers-color-scheme: dark)", color: "#080022" },
  ],
};

export default async function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSiteSettings();

  return (
    <AnimationOrchestratorProvider>
      <SmoothScroll>
        <AreaHeader navigation={settings.headerNavigation ?? []} />
        <main className="pt-14 sm:pt-12">{children}</main>
        <SiteFooter
          contact={<ContactFooter footer={getSiteFooter(settings)} />}
          fallback={
            <Footer text={settings.footerText} links={settings.footerLinks} />
          }
        />
      </SmoothScroll>
    </AnimationOrchestratorProvider>
  );
}
