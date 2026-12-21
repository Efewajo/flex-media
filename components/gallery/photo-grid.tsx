"use client";

import Image from "next/image";
import { isSignedUrl } from "@/lib/image";
import type { CSSProperties } from "react";
import type { Photo } from "@/lib/types";

/**
 * Justified rows of rounded thumbnail cards for the client gallery. Each card
 * keeps the photo's own shape. Only `thumbUrl` (about 600px) is requested here;
 * the lightbox loads the larger web-size image on demand.
 */
export function PhotoGrid({
  photos,
  onOpen,
  label,
}: {
  photos: Photo[];
  onOpen: (index: number) => void;
  label: string;
}) {
  return (
    <ul className="justified" aria-label={label}>
      {photos.map((photo, i) => (
        <li key={photo.id} data-reveal="photo" style={{ "--r": (photo.width / photo.height).toFixed(4) } as CSSProperties}>
          <button
            type="button"
            data-photo-card={photo.id}
            onClick={() => onOpen(i)}
            className="group absolute inset-0 block overflow-hidden rounded-card bg-paper-2 shadow-card"
          >
            <Image
              src={photo.thumbUrl}
              unoptimized={isSignedUrl(photo.thumbUrl)}
              alt={photo.alt}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              quality={60}
              loading={i < 4 ? "eager" : "lazy"}
              placeholder={photo.blurDataURL ? "blur" : "empty"}
              blurDataURL={photo.blurDataURL}
              className="object-cover transition-transform duration-[1.2s] ease-[var(--ease-smooth)] group-hover:scale-[1.04]"
            />
            <span className="visually-hidden">
              , open photo {i + 1} of {photos.length}
            </span>
          </button>
          <span className="ratio" aria-hidden />
        </li>
      ))}
    </ul>
  );
}
