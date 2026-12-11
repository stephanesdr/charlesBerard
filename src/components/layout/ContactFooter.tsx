import {
  emailHref,
  phoneHref,
  type SiteFooterContent,
} from "@/lib/sanity/footer";

type ContactFooterProps = {
  footer: SiteFooterContent;
};

const linkClassName =
  "text-ink no-underline transition-colors hover:text-accent-text focus-visible:text-accent-text";

/**
 * Footer partagé de la Home et de la page About (Figma « Site Ch Home », node 1:69) :
 * panneau violet translucide dans la grille, accroche centrée au-dessus des coordonnées.
 * Le contenu vient de Sanity (« Paramètres du site → Footer »).
 */
export function ContactFooter({ footer }: ContactFooterProps) {
  const tel = phoneHref(footer.phone);
  const mailto = emailHref(footer.email);
  const hasContact = Boolean(tel || mailto);

  if (!footer.tagline && !hasContact) return null;

  return (
    <footer
      data-site-footer="contact"
      className="mx-auto mt-[clamp(6rem,14vw,12rem)] mb-10 w-[calc(100%-2rem)] max-w-[84.5rem] bg-violet-10 p-[0.625rem] text-ink sm:w-[calc(100%-3rem)] lg:w-[calc(100%-4rem)]"
    >
      <div className="flex min-h-[12.25rem] flex-col items-center justify-center gap-[2.3125rem] px-4 py-8 text-center">
        {footer.tagline ? (
          <p className="m-0 max-w-[49rem] text-[clamp(1.5rem,1.852vw,1.75rem)] leading-[1.15] font-bold">
            {footer.tagline}
          </p>
        ) : null}

        {hasContact ? (
          <address className="flex flex-col items-center gap-1.5 text-[clamp(1rem,1.323vw,1.25rem)] leading-[1.21] not-italic">
            {tel ? (
              <a href={tel} className={linkClassName}>
                {footer.phone}
              </a>
            ) : null}
            {mailto ? (
              <a href={mailto} className={linkClassName}>
                {footer.email}
              </a>
            ) : null}
          </address>
        ) : null}
      </div>
    </footer>
  );
}
