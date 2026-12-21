import type { Review } from "@/lib/types";
import { ReviewRow } from "./review-row";
import { RatingSummary } from "./rating-summary";

/**
 * The one dark section. It tucks under the panel above it (which overlaps it),
 * and the closing panel below overlaps it in turn.
 */
export function Reviews({ reviews }: { reviews: Review[] }) {
  const real = reviews.filter((r) => !r.isPlaceholder);
  const average = real.length ? real.reduce((sum, r) => sum + r.rating, 0) / real.length : 0;

  return (
    <section
      aria-labelledby="reviews-title"
      data-theme="night"
      className="relative z-0 -mt-[var(--panel-overlap)] bg-night pb-[calc(var(--section-gap-s)+var(--panel-overlap))] pt-[calc(var(--section-gap-s)+var(--panel-overlap))] text-night-ink"
    >
      <div className="container grid gap-10 md:gap-14">
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <h2 id="reviews-title" data-reveal="rise" className="text-grad text-grad-night max-w-[16ch]">
            Kind words. Happy clients.
          </h2>
          {/* Hidden until real reviews exist: never show an invented rating. */}
          {real.length ? <RatingSummary average={average} count={real.length} /> : null}
        </div>
        <ReviewRow reviews={reviews} />
      </div>
    </section>
  );
}
