import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getGalleryBySlug, getGalleryPreview } from "@/lib/data";
import { hasGalleryAccess, isGalleryExpired } from "@/lib/gallery-access";
import { GalleryCover } from "@/components/gallery/gallery-cover";
import { PinForm } from "@/components/gallery/pin-form";
import { ExpiredMessage } from "@/components/gallery/expired-message";
import { ClientGallery } from "@/components/gallery/client-gallery";
import { Logo } from "@/components/site/logo";
import { ScrollEffects } from "@/components/motion/scroll-effects";

export default function GalleryPage({ params }: PageProps<"/g/[slug]">) {
  return (
    <>
      <Suspense fallback={<Opening />}>
        <GalleryGate params={params} />
      </Suspense>
      <ScrollEffects />
    </>
  );
}

/**
 * Runs on the server for every visit. Before the PIN cookie checks out, only
 * the cover, event name and date are sent to the browser.
 */
async function GalleryGate({ params }: { params: PageProps<"/g/[slug]">["params"] }) {
  const { slug } = await params;
  const preview = await getGalleryPreview(slug);
  if (!preview) notFound();

  const unlocked = await hasGalleryAccess(slug);
  const expired = isGalleryExpired(preview.expiresAt);

  if (expired) {
    return (
      <GalleryCover preview={preview}>
        <ExpiredMessage eventName={preview.eventName} />
      </GalleryCover>
    );
  }

  if (!unlocked) {
    return (
      <GalleryCover preview={preview}>
        <PinForm slug={preview.slug} />
      </GalleryCover>
    );
  }

  const gallery = await getGalleryBySlug(slug);
  if (!gallery) notFound();
  return <ClientGallery gallery={gallery} />;
}

function Opening() {
  return (
    <main className="drift-bg grid min-h-svh place-items-center">
      <div className="grid justify-items-center gap-4">
        <Logo height={56} />
        <p className="text-sm text-muted">Opening your gallery</p>
      </div>
    </main>
  );
}
