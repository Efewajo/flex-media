import { Suspense } from "react";
import Image from "next/image";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Star, Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/admin/auth";
import { findGallery, galleryThumbs } from "@/lib/admin/galleries";
import { formatDate } from "@/lib/format";
import { isGalleryExpired } from "@/lib/gallery-access";
import { Badge, Card, Empty, Loading } from "@/components/admin/ui";
import { ConfirmSubmit, SmallSubmit, SubmitButton } from "@/components/admin/form-bits";
import { PhotoUploader } from "@/components/admin/photo-uploader";
import { pillClass } from "@/components/ui/pill";
import { deleteGalleryAction, deleteGalleryPhoto, setGalleryCover, setGalleryPublished } from "../actions";
import { DetailsForm } from "./details-form";
import { SharePanel } from "./share-panel";

export const metadata = { title: "Gallery" };

export default function GalleryAdminPage({ params }: PageProps<"/admin/galleries/[id]">) {
  return (
    <>
      <Link href="/admin/galleries" className="mb-6 inline-flex items-center gap-2 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft aria-hidden className="size-4" /> All galleries
      </Link>
      <Suspense fallback={<Loading />}>
        <Manage params={params} />
      </Suspense>
    </>
  );
}

async function siteOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || /^[\d.]+(:\d+)?$/.test(host) ? "http" : "https");
  return `${proto}://${host}`;
}

async function Manage({ params }: { params: PageProps<"/admin/galleries/[id]">["params"] }) {
  await requireAdmin();
  const { id } = await params;
  const gallery = await findGallery(id);
  if (!gallery) notFound();
  const [photos, origin] = await Promise.all([galleryThumbs(gallery.id), siteOrigin()]);
  const coverId = gallery.coverPhotoId ?? photos[0]?.id;
  const expired = isGalleryExpired(gallery.expiresAt);
  const link = `${origin}/g/${gallery.slug}`;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {expired ? <Badge tone="warn">Closed</Badge> : gallery.published ? <Badge tone="good">Live</Badge> : <Badge>Draft</Badge>}
            <span className="text-sm text-muted">
              {gallery.clientName} · {formatDate(gallery.eventDate)}
            </span>
          </div>
          <h1 className="text-[length:clamp(1.75rem,1.6vw+1.25rem,2.5rem)]">{gallery.eventName}</h1>
        </div>
        {gallery.published ? (
          <a href={link} target="_blank" rel="noreferrer" className={pillClass("outline", "min-h-11 px-5")}>
            Open client view <ExternalLink aria-hidden className="size-4" />
          </a>
        ) : null}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card title={`Photos (${photos.length})`} description="The first photo is the cover unless you choose another.">
          <PhotoUploader target={{ kind: "gallery", id: gallery.id }} alt={`Photo from ${gallery.eventName}`} />
          <div className="mt-6">
            {photos.length === 0 ? (
              <Empty>No photos yet.</Empty>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {photos.map((photo, i) => {
                  const isCover = photo.id === coverId;
                  return (
                    <li key={photo.id} className="group overflow-hidden rounded-[12px] bg-paper shadow-[var(--shadow-card)]">
                      <div className="relative aspect-square">
                        <Image src={photo.thumbUrl} alt={photo.alt} fill unoptimized sizes="200px" className="object-cover" />
                        {isCover ? (
                          <span className="absolute left-2 top-2">
                            <Badge tone="dark">Cover</Badge>
                          </span>
                        ) : null}
                        <span className="num absolute bottom-2 right-2 rounded-full bg-white/85 px-2 py-0.5 text-xs">{i + 1}</span>
                      </div>
                      <div className="flex items-center justify-between gap-1 bg-white px-1 py-1">
                        {isCover ? (
                          <span className="px-3 text-xs text-muted">Cover photo</span>
                        ) : (
                          <form action={setGalleryCover}>
                            <input type="hidden" name="id" value={gallery.id} />
                            <input type="hidden" name="photoId" value={photo.id} />
                            <SmallSubmit label={`Use photo ${i + 1} as the cover`}>
                              <Star aria-hidden className="size-4" /> Cover
                            </SmallSubmit>
                          </form>
                        )}
                        <form action={deleteGalleryPhoto}>
                          <input type="hidden" name="id" value={gallery.id} />
                          <input type="hidden" name="photoId" value={photo.id} />
                          <ConfirmSubmit confirmLabel="Delete?">
                            <Trash2 aria-hidden className="size-4" />
                            <span className="visually-hidden">Delete photo {i + 1}</span>
                          </ConfirmSubmit>
                        </form>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>

        <div className="grid gap-6">
          <Card title="Visibility">
            {gallery.published ? (
              <p className="text-sm text-ink-2">Live: anyone with the link and PIN can open it{expired ? ", but it has closed. Change the closing date below to reopen it." : "."}</p>
            ) : (
              <p className="text-sm text-ink-2">
                Draft: only you can see it here. {photos.length === 0 ? "Add photos, then make it live." : "Make it live when the photos are ready."}
              </p>
            )}
            <form action={setGalleryPublished} className="mt-4">
              <input type="hidden" name="id" value={gallery.id} />
              <input type="hidden" name="publish" value={gallery.published ? "0" : "1"} />
              {gallery.published ? (
                <SubmitButton variant="outline" pendingLabel="Hiding…">
                  Back to draft
                </SubmitButton>
              ) : photos.length > 0 ? (
                <SubmitButton pendingLabel="Publishing…">Make it live</SubmitButton>
              ) : null}
            </form>
          </Card>

          <SharePanel id={gallery.id} link={link} clientName={gallery.clientName} eventName={gallery.eventName} live={gallery.published} />

          <Card title="Details">
            <DetailsForm gallery={gallery} />
          </Card>

          <Card title="Delete gallery" description="Removes the gallery and all its photos for good.">
            <form action={deleteGalleryAction}>
              <input type="hidden" name="id" value={gallery.id} />
              <ConfirmSubmit confirmLabel="Yes, delete everything" className="border border-error">
                <Trash2 aria-hidden className="size-4" /> Delete gallery
              </ConfirmSubmit>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
