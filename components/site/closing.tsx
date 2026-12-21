import { Mail, MapPin } from "lucide-react";
import { site, whatsappLink } from "@/lib/site";
import { getCategories } from "@/lib/data";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { BookPill } from "./booking/booking-provider";
import { Logo } from "./logo";

async function year() {
  "use cache";
  return new Date().getFullYear();
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

/**
 * Closing call to action on a white panel with big rounded top corners that
 * slides over the reviews, followed by the footer contact bar.
 */
export async function Closing({ bookId = "closing", service }: { bookId?: string; service?: string }) {
  // Credit the sample photos only while some category is still showing them.
  const usesSamples = (await getCategories()).some((c) => c.coverPhoto.thumbUrl.includes("picsum.photos"));
  const contacts = [
    { href: site.instagramUrl, label: "Instagram", value: site.instagramHandle, icon: <InstagramIcon /> },
    { href: `mailto:${site.email}`, label: "Email", value: site.email, icon: <Mail aria-hidden className="size-5" strokeWidth={1.6} /> },
  ];

  return (
    <div data-panel="top" className="panel panel-white panel-top -mt-[var(--panel-overlap)]">
      <section aria-labelledby="closing-title" className="container grid justify-items-center gap-8 pb-[var(--section-gap-s)] pt-[var(--section-gap)] text-center">
        <h2 id="closing-title" data-reveal="rise" className="text-grad max-w-[14ch] text-[length:var(--text-closing)]">
          {site.closingHeadline}
        </h2>
        <div data-reveal="rise">
          <BookPill id={bookId} service={service} className="min-h-14 px-8 text-md">
            Book your session
          </BookPill>
        </div>
        <p data-reveal="rise" className="text-sm text-muted">
          <span className="num font-medium text-ink">{site.projectsDelivered ?? "[Number]"}</span> projects delivered so far
        </p>
      </section>

      <footer className="border-t border-rule">
        <div className="container grid gap-8 py-10 md:grid-cols-[auto_minmax(0,1fr)] md:items-center md:gap-12">
          <Logo variant="full" height={84} />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {contacts.map((c) => (
              <li key={c.label}>
                <a
                  href={c.href}
                  className="group flex items-center gap-3 rounded-[var(--radius-card)] no-underline"
                  {...(c.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
                >
                  <span className="grid size-10 flex-none place-items-center rounded-full bg-paper text-ink transition-colors duration-[var(--dur-short)] group-hover:bg-ink group-hover:text-white">
                    {c.icon}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs text-muted">{c.label}</span>
                    <span className="block truncate text-sm">{c.value}</span>
                  </span>
                </a>
              </li>
            ))}
            <li className="flex items-center gap-3">
              <span className="grid size-10 flex-none place-items-center rounded-full bg-paper">
                <WhatsAppIcon />
              </span>
              <span className="min-w-0">
                <span className="block text-xs text-muted">WhatsApp</span>
                {site.whatsappNumbers.map((w) => (
                  <a
                    key={w.number}
                    href={whatsappLink(undefined, w.number)}
                    target="_blank"
                    rel="noreferrer"
                    className="block w-fit text-sm underline decoration-rule-2 underline-offset-[0.25em] hover:decoration-ink"
                  >
                    <span className="num">{w.display}</span>
                  </a>
                ))}
              </span>
            </li>
            <li className="flex items-center gap-3">
              <span className="grid size-10 flex-none place-items-center rounded-full bg-paper">
                <MapPin aria-hidden className="size-5" strokeWidth={1.6} />
              </span>
              <span>
                <span className="block text-xs text-muted">Location</span>
                <span className="block text-sm">{site.city}, Nigeria</span>
              </span>
            </li>
          </ul>
        </div>
        <div className="container flex flex-col gap-1 border-t border-rule py-5 text-xs text-muted md:flex-row md:justify-between">
          <p>
            © {await year()} {site.name}
          </p>
          {usesSamples ? <p>Some sample photos from picsum.photos, until Flex Media&apos;s own work replaces them.</p> : null}
        </div>
      </footer>
    </div>
  );
}
