import { Star } from "lucide-react";
import type { Review } from "@/lib/types";

const monthYear = new Intl.DateTimeFormat("en-NG", { month: "long", year: "numeric", timeZone: "Africa/Lagos" });

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function Stars({ rating, className = "size-4" }: { rating: number; className?: string }) {
  return (
    <span className="flex gap-0.5" role="img" aria-label={rating ? `${rating} out of 5 stars` : "No rating yet"}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden
          className={`${className} ${n <= rating ? "fill-star text-star" : "text-night-muted/60"}`}
          strokeWidth={1.5}
        />
      ))}
    </span>
  );
}

export function ReviewCard({ review }: { review: Review }) {
  const since = review.clientSince ? monthYear.format(new Date(`${review.clientSince}-01T12:00:00+01:00`)) : "[month year]";
  const projects = review.projectCount ?? "[N]";

  return (
    <article
      className={`flex h-full w-[min(80vw,22rem)] flex-none flex-col gap-4 rounded-[20px] border p-5 sm:p-6 ${
        review.isPlaceholder ? "border-dashed border-white/20 bg-night-2/60" : "border-white/10 bg-night-2"
      }`}
    >
      <header className="flex items-center gap-3">
        <span aria-hidden className="grid size-11 flex-none place-items-center rounded-full bg-[linear-gradient(135deg,var(--color-night-3),#3a3c42)] text-sm font-medium text-night-ink">
          {initials(review.clientName)}
        </span>
        <div className="grid gap-1">
          <h3 className="font-body text-md font-medium tracking-normal [font-stretch:100%]">{review.clientName}</h3>
          <Stars rating={review.rating} />
        </div>
      </header>
      <blockquote className="flex-1 font-light leading-relaxed text-night-ink">
        <p>{review.quote}</p>
      </blockquote>
      {review.tags.length ? (
        <ul className="flex flex-wrap gap-2" aria-label="Tags">
          {review.tags.map((tag, i) => (
            <li key={`${tag}-${i}`} className="rounded-full border border-white/15 px-3 py-1 text-xs text-night-muted">
              {tag}
            </li>
          ))}
        </ul>
      ) : null}
      <p className="text-xs text-night-muted">
        {projects} {review.projectCount === 1 ? "project" : "projects"} • Client since {since}
      </p>
    </article>
  );
}
