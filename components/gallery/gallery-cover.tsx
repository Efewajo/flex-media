import Image from "next/image";
import { isSignedUrl } from "@/lib/image";
import type { ReactNode } from "react";
import type { GalleryPreview } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { Logo } from "@/components/site/logo";
import { MorphBlobs } from "@/components/motion/morph-blobs";

/**
 * The gallery's front door, used by the locked and expired screens: a white
 * rounded panel on the drifting grey background, with the cover photo.
 * Only the cover, event name and date are known here (see GalleryPreview).
 */
export function GalleryCover({ preview, children }: { preview: GalleryPreview; children: ReactNode }) {
  return (
    <main className="drift-bg relative isolate grid min-h-svh place-items-center overflow-hidden px-3 py-6 sm:px-6 sm:py-10">
      <MorphBlobs />
      <div className="relative z-[1] grid w-full max-w-[60rem] overflow-hidden rounded-[clamp(24px,4vw,44px)] bg-white shadow-[var(--shadow-float)] md:grid-cols-[minmax(0,11fr)_minmax(0,10fr)]">
        <div className="relative h-[34svh] min-h-56 md:h-auto md:min-h-[34rem]">
          <Image
            src={preview.coverPhoto.webUrl}
            unoptimized={isSignedUrl(preview.coverPhoto.webUrl)}
            alt={preview.coverPhoto.alt}
            fill
            sizes="(max-width: 768px) 100vw, 520px"
            quality={60}
            preload
            placeholder={preview.coverPhoto.blurDataURL ? "blur" : "empty"}
            blurDataURL={preview.coverPhoto.blurDataURL}
            className="object-cover"
          />
        </div>

        <div className="flex flex-col justify-between gap-10 px-6 py-8 sm:px-10 sm:py-10">
          <Logo variant="full" height={88} />
          <div className="grid gap-7">
            <div className="grid gap-2">
              <p className="text-sm text-muted">{formatDate(preview.eventDate)}</p>
              <h1 className="text-grad text-[length:clamp(2rem,2.4vw+1.2rem,3rem)]">{preview.eventName}</h1>
            </div>
            {children}
          </div>
        </div>
      </div>
    </main>
  );
}
