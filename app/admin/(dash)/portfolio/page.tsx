import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { listCategoriesAdmin } from "@/lib/admin/portfolio";
import { formatNaira } from "@/lib/format";
import { Badge, Card, Loading, PageHeader } from "@/components/admin/ui";

export const metadata = { title: "Portfolio" };

export default function PortfolioPage() {
  return (
    <>
      <PageHeader title="Portfolio" description="The photos and wording on the public site, one category at a time." />
      <Suspense fallback={<Loading />}>
        <Categories />
      </Suspense>
    </>
  );
}

async function Categories() {
  await requireAdmin();
  const categories = await listCategoriesAdmin();
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {categories.map((c) => (
        <li key={c.slug}>
          <Link href={`/admin/portfolio/${c.slug}`} className="block rounded-[22px] transition-transform hover:-translate-y-0.5">
            <Card>
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-lg">{c.name}</h2>
                {c.photoCount === 0 ? <Badge tone="warn">Sample photos showing</Badge> : <Badge tone="good">{c.photoCount} photos</Badge>}
              </div>
              <p className="mt-2 line-clamp-2 text-sm text-muted">{c.intro}</p>
              <p className="mt-3 text-sm text-ink-2">From {formatNaira(c.priceFromNaira)}</p>
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}
