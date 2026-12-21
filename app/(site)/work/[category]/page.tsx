import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TopBar } from "@/components/site/top-bar";
import { CategoryHero } from "@/components/site/category-hero";
import { Reviews } from "@/components/site/reviews/reviews";
import { Closing } from "@/components/site/closing";
import { PortfolioGrid } from "@/components/gallery/portfolio-grid";
import { MorphBlobs } from "@/components/motion/morph-blobs";
import { ScrollEffects } from "@/components/motion/scroll-effects";
import { getCategories, getCategory, getPortfolioPhotos, getReviews } from "@/lib/data";

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[category]">): Promise<Metadata> {
  const category = await getCategory((await params).category);
  if (!category) return {};
  return { title: category.name, description: category.intro };
}

export default async function CategoryPage({ params }: PageProps<"/work/[category]">) {
  const { category: slug } = await params;
  const category = await getCategory(slug);
  if (!category) notFound();

  const [photos, reviews] = await Promise.all([getPortfolioPhotos(category.slug), getReviews()]);

  return (
    <>
      <TopBar variant="category" book={{ id: "bar-category", label: "Book", service: category.slug }} />
      <main className="flex flex-col">
        <CategoryHero category={category} />

        {/* The panel rises over the hero. */}
        <div
          data-panel="top"
          className="drift-bg panel-top panel-bottom relative isolate z-[1] -mt-[calc(var(--panel-overlap)*2)] overflow-hidden"
        >
          <MorphBlobs />
          <section aria-labelledby="media-title" className="container relative z-[1] pb-[var(--section-gap)] pt-[var(--section-gap-s)]">
            <p data-reveal="rise" className="lead text-ink-2">
              {category.intro}
            </p>
            <h2 id="media-title" className="mb-6 mt-12 font-body text-xs font-medium uppercase tracking-[0.24em] text-muted [font-stretch:100%] md:mt-16">
              Media
            </h2>
            <PortfolioGrid photos={photos} category={{ slug: category.slug, name: category.name }} />
          </section>
        </div>

        <Reviews reviews={reviews} />
      </main>
      <Closing service={category.slug} />
      <ScrollEffects />
    </>
  );
}
