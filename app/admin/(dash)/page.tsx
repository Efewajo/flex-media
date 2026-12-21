import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { listGalleries } from "@/lib/admin/galleries";
import { listCategoriesAdmin } from "@/lib/admin/portfolio";
import { bookingCounts, listReviews } from "@/lib/admin/records";
import { isGalleryExpired } from "@/lib/gallery-access";
import { Card, Loading, PageHeader } from "@/components/admin/ui";

export const metadata = { title: "Overview" };

export default function OverviewPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Overview />
    </Suspense>
  );
}

function Stat({ href, label, value, detail }: { href: string; label: string; value: number | string; detail: string }) {
  return (
    <Link href={href} className="block rounded-[22px] transition-transform hover:-translate-y-0.5">
      <Card className="h-full">
        <p className="text-sm text-muted">{label}</p>
        <p className="num mt-1 font-display text-4xl font-[750] [font-stretch:125%]">{value}</p>
        <p className="mt-2 text-sm text-ink-2">{detail}</p>
      </Card>
    </Link>
  );
}

async function Overview() {
  const admin = await requireAdmin();
  const [counts, galleries, categories, reviews] = await Promise.all([bookingCounts(), listGalleries(), listCategoriesAdmin(), listReviews()]);
  const live = galleries.filter((g) => g.published && !isGalleryExpired(g.expiresAt)).length;
  const drafts = galleries.filter((g) => !g.published).length;
  const photos = categories.reduce((n, c) => n + c.photoCount, 0);
  const emptyCategories = categories.filter((c) => c.photoCount === 0).length;
  const shownReviews = reviews.filter((r) => r.published).length;

  return (
    <>
      <PageHeader title="Welcome back" description={`Signed in as ${admin.email}.`} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat href="/admin/bookings" label="New booking requests" value={counts.new} detail={counts.new ? "Waiting for a reply" : "All caught up"} />
        <Stat href="/admin/galleries" label="Live galleries" value={live} detail={drafts ? `${drafts} in draft` : "No drafts"} />
        <Stat
          href="/admin/portfolio"
          label="Portfolio photos"
          value={photos}
          detail={emptyCategories ? `${emptyCategories} ${emptyCategories === 1 ? "category still shows" : "categories still show"} sample photos` : "Every category has your photos"}
        />
        <Stat href="/admin/reviews" label="Reviews on the site" value={shownReviews} detail={shownReviews ? `${reviews.length - shownReviews} hidden` : "Placeholders are showing"} />
      </div>
    </>
  );
}
