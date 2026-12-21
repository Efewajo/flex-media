"use client";

import Image from "next/image";
import { isSignedUrl } from "@/lib/image";
import { useRef, useState } from "react";
import { Expand } from "lucide-react";
import type { Photo } from "@/lib/types";
import { pillClass } from "@/components/ui/pill";
import { BookPill } from "@/components/site/booking/booking-provider";
import { Lightbox } from "./lightbox";

const PAGE = 9;

/**
 * Portrait photo cards, 3 across (2 on phones), with "Load more" instead of
 * page numbers. Only thumbnails load here; the lightbox fetches the larger file.
 * TODO (Supabase): fetch each page with getPortfolioPhotos(slug, { offset, limit })
 * instead of receiving every photo up front.
 */
export function PortfolioGrid({ photos, category }: { photos: Photo[]; category: { slug: string; name: string } }) {
  const [shown, setShown] = useState(Math.min(PAGE, photos.length));
  const [index, setIndex] = useState<number | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const visible = photos.slice(0, shown);

  function loadMore() {
    const firstNew = shown;
    setShown((n) => Math.min(n + PAGE, photos.length));
    // Move focus to the first new photo, so keyboard users carry on from there.
    requestAnimationFrame(() => listRef.current?.querySelectorAll<HTMLButtonElement>("button")[firstNew]?.focus({ preventScroll: true }));
  }

  return (
    <>
      <ul ref={listRef} className="grid grid-cols-2 gap-[var(--gap-columns)] md:grid-cols-3" aria-label={`${category.name} photos`}>
        {visible.map((photo, i) => (
          <li key={photo.id} data-reveal="photo">
            <button
              type="button"
              data-photo-card={photo.id}
              onClick={() => setIndex(i)}
              className="group relative block aspect-[4/5] w-full overflow-hidden rounded-card bg-paper-2 shadow-card"
            >
              <Image
                src={photo.thumbUrl}
                unoptimized={isSignedUrl(photo.thumbUrl)}
                alt={photo.alt}
                fill
                sizes="(max-width: 768px) 50vw, (max-width: 1360px) 33vw, 440px"
                quality={60}
                loading={i < 3 ? "eager" : "lazy"}
                placeholder={photo.blurDataURL ? "blur" : "empty"}
                blurDataURL={photo.blurDataURL}
                className="object-cover transition-transform duration-[1.2s] ease-[var(--ease-smooth)] group-hover:scale-[1.04]"
              />
              <span
                aria-hidden
                className="absolute right-2.5 top-2.5 grid size-9 place-items-center rounded-full bg-white/85 text-ink shadow-[var(--shadow-card)] backdrop-blur transition-transform duration-[var(--dur-short)] ease-[var(--ease-smooth)] group-hover:scale-110"
              >
                <Expand className="size-4" strokeWidth={1.8} />
              </span>
              <span className="visually-hidden">
                , open photo {i + 1} of {photos.length}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-10 grid justify-items-center gap-3">
        <p className="num text-sm text-muted" aria-live="polite">
          Showing {shown} of {photos.length}
        </p>
        {shown < photos.length ? (
          <button type="button" onClick={loadMore} className={pillClass("outline", "min-w-40")}>
            Load more
          </button>
        ) : null}
      </div>

      <Lightbox
        photos={visible}
        index={index}
        onIndexChange={setIndex}
        label={`${category.name} photo viewer`}
        renderAction={() => (
          <BookPill id="lightbox" service={category.slug} className="min-w-56 shadow-[0_14px_40px_-10px_rgb(0_0_0/0.7)]">
            Book {category.name}
          </BookPill>
        )}
      />
    </>
  );
}
