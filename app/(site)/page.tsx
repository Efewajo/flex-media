import { TopBar } from "@/components/site/top-bar";
import { Intro } from "@/components/site/intro/intro";
import { CategoryCards } from "@/components/site/category-cards";
import { Reviews } from "@/components/site/reviews/reviews";
import { Closing } from "@/components/site/closing";
import { MorphBlobs } from "@/components/motion/morph-blobs";
import { ScrollEffects } from "@/components/motion/scroll-effects";
import { getCategories, getReviews } from "@/lib/data";

export default async function HomePage() {
  const [categories, reviews] = await Promise.all([getCategories(), getReviews()]);

  return (
    <>
      <TopBar variant="home" book={{ id: "bar-home", label: "Book" }} />
      <main className="flex flex-col">
        {/* Intro and categories share one drifting grey panel with big rounded bottom corners. */}
        <div data-panel="bottom" className="drift-bg panel-bottom relative isolate z-[1] overflow-hidden">
          <MorphBlobs />
          <Intro />
          <section id="categories" aria-labelledby="categories-title" className="container relative z-[1] scroll-mt-24 pb-[var(--section-gap)]">
            <h2 id="categories-title" className="visually-hidden">
              Our work
            </h2>
            <CategoryCards categories={categories} />
          </section>
        </div>

        <Reviews reviews={reviews} />
      </main>
      <Closing />
      <ScrollEffects />
    </>
  );
}
