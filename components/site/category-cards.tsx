"use client";

import Image from "next/image";
import Link from "next/link";
import { ViewTransition, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, m, useInView } from "motion/react";
import { ChevronRight } from "lucide-react";
import type { Category } from "@/lib/types";
import { smoothEase, smoothSpring } from "@/components/motion/motion-provider";

function subscribeHover(cb: () => void) {
  const mq = window.matchMedia("(hover: hover)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** 4 across on desktop, 2×2 on tablet and phone. */
export function CategoryCards({ categories }: { categories: Category[] }) {
  return (
    <ul className="grid grid-cols-2 gap-[var(--gap-columns)] lg:grid-cols-4">
      {categories.map((category, i) => (
        <li key={category.slug} data-reveal="card">
          <CategoryCard category={category} priority={i < 2} />
        </li>
      ))}
    </ul>
  );
}

/**
 * On hover (desktop) or once mostly in view (phone): the frame softens, the
 * photo crossfades to a second photo, and the chevron stretches into a "View"
 * pill. Tapping morphs the photo and title into the category page hero
 * (shared elements across the route change, via React <ViewTransition>).
 */
function CategoryCard({ category, priority }: { category: Category; priority: boolean }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [hovered, setHovered] = useState(false);
  const canHover = useSyncExternalStore(subscribeHover, () => window.matchMedia("(hover: hover)").matches, () => true);
  const inView = useInView(ref, { amount: 0.7 });
  const active = canHover ? hovered : inView;

  return (
    <Link
      ref={ref}
      href={`/work/${category.slug}`}
      transitionTypes={["nav-forward"]}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      className="group block rounded-[var(--radius-card)] no-underline focus-visible:outline-offset-4"
    >
      <m.div
        className="relative aspect-[3/4] overflow-hidden bg-paper-2 shadow-card"
        initial={false}
        animate={{ borderRadius: active ? 28 : 12, scale: active ? 0.985 : 1 }}
        transition={smoothSpring}
      >
        <ViewTransition name={`cat-photo-${category.slug}`} share="morph morph-photo" default="none">
          <div className="absolute inset-0">
            <Image
              src={category.coverPhoto.webUrl}
              alt=""
              fill
              sizes="(max-width: 1024px) 50vw, 25vw"
              quality={60}
              preload={priority}
              placeholder={category.coverPhoto.blurDataURL ? "blur" : "empty"}
              blurDataURL={category.coverPhoto.blurDataURL}
              className="object-cover"
            />
            <m.div
              className="absolute inset-0"
              initial={false}
              animate={{ opacity: active ? 1 : 0 }}
              transition={{ duration: 0.9, ease: smoothEase }}
            >
              <Image src={category.hoverPhoto.webUrl} alt="" fill sizes="(max-width: 1024px) 50vw, 25vw" quality={60} className="object-cover" />
            </m.div>
          </div>
        </ViewTransition>

        <div aria-hidden className="absolute inset-x-0 bottom-0 h-3/5 bg-[linear-gradient(to_top,rgb(14_15_17/0.82),rgb(14_15_17/0.35)_45%,transparent)]" />

        {/* Chevron that stretches into a "View" pill */}
        <m.span
          layout
          aria-hidden
          className="absolute left-3 top-3 flex h-9 items-center gap-1 overflow-hidden bg-white/90 pl-2.5 pr-2.5 text-ink shadow-[var(--shadow-card)] backdrop-blur"
          style={{ borderRadius: 999 }}
          transition={smoothSpring}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {active ? (
              <m.span
                key="view"
                layout="position"
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -6 }}
                className="pl-1 text-xs font-medium"
              >
                View
              </m.span>
            ) : null}
          </AnimatePresence>
          <m.span layout="position">
            <ChevronRight className="size-4" strokeWidth={2} />
          </m.span>
        </m.span>

        <ViewTransition name={`cat-title-${category.slug}`} share="morph" default="none">
          <h3 className="absolute bottom-0 left-0 max-w-full p-3.5 text-[length:clamp(1rem,0.9vw+0.75rem,1.4rem)] leading-[1.08] text-white sm:p-5">
            {category.name}
          </h3>
        </ViewTransition>
      </m.div>
    </Link>
  );
}
