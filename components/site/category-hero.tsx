import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import { ArrowLeft } from "lucide-react";
import type { Category } from "@/lib/types";
import { BookPill } from "./booking/booking-provider";

/**
 * Full-bleed photo with a slow zoom and gentle parallax. The photo and title
 * share view-transition names with the home page card, so the card morphs
 * into this hero (and back, via the back button).
 */
export function CategoryHero({ category }: { category: Category }) {
  const photo = category.coverPhoto;
  return (
    <section aria-labelledby="category-title" data-theme="night" className="relative isolate h-[94svh] min-h-[560px] overflow-hidden bg-night text-white">
      <ViewTransition name={`cat-photo-${category.slug}`} share="morph morph-photo" default="none">
        <div className="absolute inset-0 -z-10">
          <div data-parallax="16" className="absolute inset-0">
            <div className="hero-zoom absolute inset-0">
              <Image
                src={photo.webUrl}
                alt={photo.alt}
                fill
                sizes="100vw"
                quality={70}
                preload
                fetchPriority="high"
                placeholder={photo.blurDataURL ? "blur" : "empty"}
                blurDataURL={photo.blurDataURL}
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </ViewTransition>
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgb(14_15_17/0.45)_0%,transparent_28%,transparent_45%,rgb(14_15_17/0.78)_100%)]" />

      <Link
        href="/#categories"
        transitionTypes={["nav-back"]}
        className="icon-btn absolute left-[var(--gutter)] top-[max(1rem,env(safe-area-inset-top))] size-12 border border-white/30 bg-white/15 text-white backdrop-blur-md hover:bg-white/25"
        aria-label="Back to all work"
      >
        <ArrowLeft aria-hidden className="size-5" strokeWidth={1.7} />
      </Link>

      <div className="container absolute inset-x-0 bottom-[calc(var(--panel-overlap)*2+var(--space-xl))] grid justify-items-start gap-7">
        <ViewTransition name={`cat-title-${category.slug}`} share="morph" default="none">
          <h1 id="category-title" className="max-w-[13ch] text-[length:var(--text-hero)] uppercase leading-[0.94] text-white">
            {category.name}
          </h1>
        </ViewTransition>
        <BookPill id="hero" service={category.slug} className="min-h-14 px-7 text-md">
          Book {category.name}
        </BookPill>
      </div>
    </section>
  );
}
