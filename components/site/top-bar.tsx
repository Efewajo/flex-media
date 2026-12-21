"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { ArrowLeft, Mail } from "lucide-react";
import { site, whatsappLink } from "@/lib/site";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { smoothEase, smoothSpring } from "@/components/motion/motion-provider";
import { BookPill } from "./booking/booking-provider";
import { PayButton } from "./pay";
import { Logo } from "./logo";

/**
 * Home: a full-width bar over the intro (email and WhatsApp on the left, Pay on
 * the right) that morphs into a compact floating pill once you scroll.
 * Category pages: the hero has its own back button, so the floating bar only
 * slides in after the hero has scrolled away.
 */
export function TopBar({
  variant = "home",
  book,
}: {
  variant?: "home" | "category";
  book: { id: string; label: string; service?: string };
}) {
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const threshold = () => (variant === "home" ? 72 : window.innerHeight * 0.62);
    const update = () => setCompact(window.scrollY > threshold());
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [variant]);

  const show = variant === "home" || compact;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[var(--z-sticky-nav)] flex justify-center px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <AnimatePresence initial={false}>
        {show ? (
          <m.header
            key="bar"
            layout
            initial={{ opacity: 0, y: -24 }}
            animate={{ opacity: 1, y: 0, borderRadius: compact ? 999 : 0 }}
            exit={{ opacity: 0, y: -24, transition: { duration: 0.3, ease: smoothEase } }}
            transition={smoothSpring}
            className={`pointer-events-auto w-full ${
              compact
                ? "max-w-[38rem] border border-white/70 bg-white/80 shadow-[var(--shadow-float)] backdrop-blur-xl backdrop-saturate-150"
                : "max-w-[var(--container)] border border-transparent bg-transparent"
            }`}
            style={{ borderRadius: compact ? 999 : 0 }}
          >
            <div className={`flex items-center justify-between gap-2 ${compact ? "h-14 px-2" : "h-14 px-1 md:h-16 md:px-[calc(var(--gutter)-0.75rem)]"}`}>
              <m.div layout="position" className="flex items-center">
                {variant === "category" ? (
                  <Link href="/#categories" className="icon-btn hover:bg-paper-2" aria-label="Back to all work">
                    <ArrowLeft aria-hidden className="size-5" strokeWidth={1.6} />
                  </Link>
                ) : (
                  <>
                    <a href={`mailto:${site.email}`} className="icon-btn hover:bg-white/70" aria-label={`Email ${site.name}`}>
                      <Mail aria-hidden className="size-5" strokeWidth={1.6} />
                    </a>
                    <a href={whatsappLink()} target="_blank" rel="noreferrer" className="icon-btn hover:bg-white/70" aria-label={`Chat with ${site.name} on WhatsApp`}>
                      <WhatsAppIcon />
                    </a>
                  </>
                )}
              </m.div>

              <AnimatePresence initial={false}>
                {compact ? (
                  <m.div
                    key="mark"
                    layout="position"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="hidden sm:block"
                  >
                    <Link href="/" aria-label={`${site.name}, home`} className="block rounded-full px-2 py-1">
                      <Logo height={30} />
                    </Link>
                  </m.div>
                ) : null}
              </AnimatePresence>

              <m.div layout="position" className="flex items-center gap-2">
                <PayButton id={variant} />
                <AnimatePresence initial={false}>
                  {compact ? (
                    <m.div
                      key="book"
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: "auto" }}
                      exit={{ opacity: 0, width: 0 }}
                      transition={{ duration: 0.5, ease: smoothEase }}
                      className="overflow-hidden"
                    >
                      <BookPill id={book.id} service={book.service} className="min-h-10 px-5">
                        {book.label}
                      </BookPill>
                    </m.div>
                  ) : null}
                </AnimatePresence>
              </m.div>
            </div>
          </m.header>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
