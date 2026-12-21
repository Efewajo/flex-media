import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { listGalleries } from "@/lib/admin/galleries";
import { formatDate } from "@/lib/format";
import { isGalleryExpired } from "@/lib/gallery-access";
import { Badge, Card, Empty, Loading, PageHeader } from "@/components/admin/ui";
import { PillLink } from "@/components/ui/pill";

export const metadata = { title: "Galleries" };

export default function GalleriesPage() {
  return (
    <>
      <PageHeader
        title="Client galleries"
        description="Private photo deliveries. Each one has its own link and PIN."
        action={
          <PillLink href="/admin/galleries/new" className="min-h-11 px-6">
            New gallery
          </PillLink>
        }
      />
      <Suspense fallback={<Loading />}>
        <GalleryList />
      </Suspense>
    </>
  );
}

async function GalleryList() {
  await requireAdmin();
  const galleries = await listGalleries();
  if (galleries.length === 0) return <Empty>No galleries yet. Create one to deliver a client&apos;s photos.</Empty>;

  return (
    <Card>
      <ul className="-my-3 divide-y divide-rule">
        {galleries.map((g) => {
          const expired = isGalleryExpired(g.expiresAt);
          return (
            <li key={g.id}>
              <Link href={`/admin/galleries/${g.id}`} className="-mx-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-[14px] px-3 py-4 hover:bg-paper">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{g.eventName}</p>
                  <p className="text-sm text-muted">
                    {g.clientName} · {formatDate(g.eventDate)} · <span className="num">{g.photoCount}</span> {g.photoCount === 1 ? "photo" : "photos"}
                  </p>
                </div>
                {expired ? <Badge tone="warn">Closed {formatDate(g.expiresAt)}</Badge> : g.published ? <Badge tone="good">Live</Badge> : <Badge>Draft</Badge>}
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
