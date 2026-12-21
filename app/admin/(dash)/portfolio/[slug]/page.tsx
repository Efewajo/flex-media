import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDown, ArrowLeft, ArrowUp, ExternalLink, Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/admin/auth";
import { categoryPhotos, findCategory } from "@/lib/admin/portfolio";
import { Badge, Card, Empty, Loading } from "@/components/admin/ui";
import { ConfirmSubmit, SmallSubmit } from "@/components/admin/form-bits";
import { PhotoUploader } from "@/components/admin/photo-uploader";
import { pillClass } from "@/components/ui/pill";
import { deletePortfolioPhoto, movePortfolioPhoto, setCategoryPhoto } from "../actions";
import { CategoryForm } from "./category-form";
import { AltForm } from "./alt-form";

export const metadata = { title: "Portfolio category" };

export default function CategoryAdminPage({ params }: PageProps<"/admin/portfolio/[slug]">) {
  return (
    <>
      <Link href="/admin/portfolio" className="mb-6 inline-flex items-center gap-2 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft aria-hidden className="size-4" /> Portfolio
      </Link>
      <Suspense fallback={<Loading />}>
        <Manage params={params} />
      </Suspense>
    </>
  );
}

function Hidden({ slug, photoId }: { slug: string; photoId: string }) {
  return (
    <>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="photoId" value={photoId} />
    </>
  );
}

async function Manage({ params }: { params: PageProps<"/admin/portfolio/[slug]">["params"] }) {
  await requireAdmin();
  const { slug } = await params;
  const category = await findCategory(slug);
  if (!category) notFound();
  const photos = await categoryPhotos(category.slug);
  const coverId = category.coverPhotoId ?? photos[0]?.id;
  const hoverId = category.hoverPhotoId ?? photos[1]?.id ?? coverId;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[length:clamp(1.75rem,1.6vw+1.25rem,2.5rem)]">{category.name}</h1>
        <a href={`/work/${category.slug}`} target="_blank" rel="noreferrer" className={pillClass("outline", "min-h-11 px-5")}>
          View on site <ExternalLink aria-hidden className="size-4" />
        </a>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card
          title={`Photos (${photos.length})`}
          description={
            photos.length === 0
              ? "The site shows sample photos here until you add your own."
              : "Shown on the site in this order. The cover is on the home page card; the hover photo shows when the card is touched or hovered."
          }
        >
          <PhotoUploader target={{ kind: "portfolio", slug: category.slug }} alt={`${category.name} photo by Flex Media`} />
          <div className="mt-6">
            {photos.length === 0 ? (
              <Empty>No photos yet.</Empty>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {photos.map((photo, i) => (
                  <li key={photo.id} className="overflow-hidden rounded-[12px] bg-white shadow-[var(--shadow-card)]">
                    <div className="relative aspect-[4/5] bg-paper">
                      <Image src={photo.thumbUrl} alt={photo.alt} fill sizes="(max-width: 640px) 100vw, 300px" quality={60} className="object-cover" />
                      <div className="absolute left-2 top-2 flex gap-1">
                        {photo.id === coverId ? <Badge tone="dark">Cover</Badge> : null}
                        {photo.id === hoverId ? <Badge tone="dark">Hover</Badge> : null}
                      </div>
                      <span className="num absolute bottom-2 right-2 rounded-full bg-white/85 px-2 py-0.5 text-xs">{i + 1}</span>
                    </div>
                    <div className="grid gap-2 p-3">
                      <AltForm slug={category.slug} photoId={photo.id} alt={photo.alt} n={i + 1} />
                      <div className="flex flex-wrap items-center gap-0.5">
                        <form action={movePortfolioPhoto}>
                          <Hidden slug={category.slug} photoId={photo.id} />
                          <input type="hidden" name="direction" value="up" />
                          <SmallSubmit label={`Move photo ${i + 1} earlier`}>
                            <ArrowUp aria-hidden className="size-4" />
                          </SmallSubmit>
                        </form>
                        <form action={movePortfolioPhoto}>
                          <Hidden slug={category.slug} photoId={photo.id} />
                          <input type="hidden" name="direction" value="down" />
                          <SmallSubmit label={`Move photo ${i + 1} later`}>
                            <ArrowDown aria-hidden className="size-4" />
                          </SmallSubmit>
                        </form>
                        {photo.id !== coverId ? (
                          <form action={setCategoryPhoto}>
                            <Hidden slug={category.slug} photoId={photo.id} />
                            <input type="hidden" name="role" value="cover" />
                            <SmallSubmit label={`Use photo ${i + 1} as the cover`}>Cover</SmallSubmit>
                          </form>
                        ) : null}
                        {photo.id !== hoverId ? (
                          <form action={setCategoryPhoto}>
                            <Hidden slug={category.slug} photoId={photo.id} />
                            <input type="hidden" name="role" value="hover" />
                            <SmallSubmit label={`Use photo ${i + 1} as the hover photo`}>Hover</SmallSubmit>
                          </form>
                        ) : null}
                        <form action={deletePortfolioPhoto} className="ml-auto">
                          <Hidden slug={category.slug} photoId={photo.id} />
                          <ConfirmSubmit confirmLabel="Delete?">
                            <Trash2 aria-hidden className="size-4" />
                            <span className="visually-hidden">Delete photo {i + 1}</span>
                          </ConfirmSubmit>
                        </form>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <Card title="Wording">
          <CategoryForm category={category} />
        </Card>
      </div>
    </div>
  );
}
