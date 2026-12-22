"use client";

import Image from "next/image";
import { isSignedUrl } from "@/lib/image";
import { Download, Lock } from "lucide-react";
import { useId, useState } from "react";
import { m } from "motion/react";
import type { Gallery, Photo } from "@/lib/types";
import { formatBytes, formatDate } from "@/lib/format";
import { site, whatsappLink } from "@/lib/site";
import { pillClass } from "@/components/ui/pill";
import { Logo } from "@/components/site/logo";
import { MorphBlobs } from "@/components/motion/morph-blobs";
import { smoothSpring } from "@/components/motion/motion-provider";
import { PhotoGrid } from "./photo-grid";
import { DownloadAll } from "./download-all";
import { Lightbox } from "./lightbox";
import { ReviewDialog } from "./review-dialog";

type Quality = "original" | "web";

/** The unlocked delivery screen. Only rendered after the server has checked the PIN cookie. */
export function ClientGallery({ gallery }: { gallery: Gallery }) {
  const [index, setIndex] = useState<number | null>(null);
  const [quality, setQuality] = useState<Quality>("original");
  const [reviewOpen, setReviewOpen] = useState(false);
  const qualityName = useId();
  // Downloads stay locked until the client leaves a review (the server also
  // holds back the download links until then).
  const askForReview = gallery.reviewed ? undefined : () => setReviewOpen(true);

  const photoFile = (photo: Photo) =>
    quality === "original"
      ? { url: photo.originalUrl, size: photo.originalSizeBytes }
      : { url: photo.webUrl, size: photo.webSizeBytes };

  const options: { value: Quality; title: string; detail: string; size: number }[] = [
    { value: "original", title: "Full quality", detail: "Best for printing and keeping", size: gallery.zipSizeBytes },
    { value: "web", title: "Smaller files", detail: "For phones and social media, uses less data", size: gallery.webZipSizeBytes },
  ];
  const chosen = options.find((o) => o.value === quality)!;

  return (
    <div className="flex min-h-svh flex-col bg-paper">
      <main className="flex-1">
        {/* Cover photo */}
        <section aria-label="Cover" data-theme="night" className="relative isolate h-[64svh] min-h-[420px] overflow-hidden bg-night">
          <div data-parallax="14" className="absolute inset-0 -z-10">
            <div className="hero-zoom absolute inset-0">
              <Image
                src={gallery.coverPhoto.webUrl}
                unoptimized={isSignedUrl(gallery.coverPhoto.webUrl)}
                alt={gallery.coverPhoto.alt}
                fill
                sizes="100vw"
                quality={60}
                preload
                placeholder={gallery.coverPhoto.blurDataURL ? "blur" : "empty"}
                blurDataURL={gallery.coverPhoto.blurDataURL}
                className="object-cover"
              />
            </div>
          </div>
          <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgb(14_15_17/0.5),transparent_35%)]" />
          <div className="container flex items-center justify-between pt-[max(1rem,env(safe-area-inset-top))]">
            <Logo tone="night" height={40} />
            <a
              href={whatsappLink(`Hi Flex Media, I have a question about my gallery "${gallery.eventName}".`)}
              target="_blank"
              rel="noreferrer"
              className={pillClass("ghost-night", "min-h-10 px-5 backdrop-blur-md")}
            >
              Need help?
            </a>
          </div>
        </section>

        {/* Panel rising over the cover */}
        <div data-panel="top" className="drift-bg panel-top relative isolate z-[1] -mt-[calc(var(--panel-overlap)*2)] overflow-hidden">
          <MorphBlobs />
          <div className="container relative z-[1] grid gap-10 pt-[var(--section-gap-s)] lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-16">
            <div data-reveal="rise">
              <h1 className="text-grad text-[length:clamp(2.25rem,3vw+1.25rem,4.25rem)]">{gallery.eventName}</h1>
              <dl className="mt-7 flex flex-wrap gap-2.5 text-sm">
                {[
                  { label: "Date", value: formatDate(gallery.eventDate) },
                  { label: "Photos", value: String(gallery.photos.length) },
                  { label: "Available until", value: formatDate(gallery.expiresAt), strong: true },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 shadow-[var(--shadow-card)]">
                    <dt className="text-muted">{item.label}</dt>
                    <dd className={`num ${item.strong ? "font-medium text-ink" : ""}`}>{item.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-5 max-w-[46ch] text-sm text-muted">Download your photos before then. After that date this gallery closes.</p>
            </div>

            <div data-reveal="rise" className="grid content-start gap-5">
              <fieldset>
                <legend className="mb-3 text-sm font-medium">Download size</legend>
                <div className="relative grid grid-cols-2 rounded-full bg-white p-1.5 shadow-[var(--shadow-card)]">
                  {options.map((option) => {
                    const on = quality === option.value;
                    return (
                      <label
                        key={option.value}
                        className="relative grid cursor-pointer justify-items-center rounded-full px-3 py-2.5 text-center has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus"
                      >
                        {on ? (
                          <m.span layoutId="quality-indicator" transition={smoothSpring} className="absolute inset-0 rounded-full bg-[linear-gradient(110deg,var(--color-pill-a),var(--color-pill-b))]" />
                        ) : null}
                        <input
                          type="radio"
                          name={qualityName}
                          value={option.value}
                          checked={on}
                          onChange={() => setQuality(option.value)}
                          className="visually-hidden"
                        />
                        <span className={`relative text-sm font-medium transition-colors duration-[var(--dur-short)] ${on ? "text-white" : "text-ink"}`}>{option.title}</span>
                        <span className={`num relative text-xs transition-colors duration-[var(--dur-short)] ${on ? "text-white/80" : "text-muted"}`}>{formatBytes(option.size)}</span>
                      </label>
                    );
                  })}
                </div>
                <p className="mt-3 text-sm text-muted">{chosen.detail}.</p>
              </fieldset>

              {gallery.reviewed ? null : (
                <p className="flex items-start gap-2.5 rounded-[var(--radius-card)] bg-white/80 px-4 py-3 text-sm text-ink-2 shadow-[var(--shadow-card)]">
                  <Lock aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={1.7} />
                  <span>
                    Leave us a quick review to unlock your downloads.{" "}
                    <button type="button" onClick={() => setReviewOpen(true)} className="font-medium text-ink underline decoration-1 underline-offset-[0.25em]">
                      Write a review
                    </button>
                  </span>
                </p>
              )}

              <DownloadAll
                key={quality}
                items={gallery.photos.map((p) => ({ url: photoFile(p).url, size: photoFile(p).size }))}
                eventName={gallery.eventName}
                smaller={quality === "web"}
                onLocked={askForReview}
              />
            </div>
          </div>

          <section aria-labelledby="photos-title" className="mx-auto mt-4 max-w-[var(--container)] px-2 pb-[var(--section-gap-s)] md:px-[var(--gutter)]">
            <h2 id="photos-title" className="visually-hidden">
              Photos
            </h2>
            <p className="mb-4 px-2 text-sm text-muted md:px-0">Tap a photo to see it large and download it.</p>
            <PhotoGrid photos={gallery.photos} onOpen={setIndex} label={`${gallery.eventName} photos`} />
          </section>
        </div>
      </main>

      <footer className="bg-white">
        <div className="container flex flex-col gap-2 py-6 text-sm text-muted md:flex-row md:justify-between">
          <p>Photographed by {site.name}</p>
          <a href={whatsappLink()} target="_blank" rel="noreferrer" className="underline decoration-1 underline-offset-[0.25em]">
            Book your next shoot
          </a>
        </div>
      </footer>

      <Lightbox
        photos={gallery.photos}
        index={index}
        onIndexChange={setIndex}
        label={`${gallery.eventName} photo viewer`}
        renderAction={(photo) => {
          const file = photoFile(photo);
          const content = (
            <>
              <Download aria-hidden className="size-5" strokeWidth={1.7} />
              <span>
                Download <span className="num">({formatBytes(file.size)})</span>
              </span>
            </>
          );
          return (
            <div className="grid justify-items-center gap-2">
              {askForReview ? (
                <button type="button" onClick={askForReview} className={pillClass("light", "min-w-56")}>
                  {content}
                </button>
              ) : (
                <a href={file.url} download className={pillClass("light", "min-w-56")}>
                  {content}
                </a>
              )}
            </div>
          );
        }}
      />

      <ReviewDialog
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        slug={gallery.slug}
        clientName={gallery.clientName}
        eventName={gallery.eventName}
      />
    </div>
  );
}
