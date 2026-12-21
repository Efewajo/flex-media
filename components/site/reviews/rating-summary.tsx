"use client";

import { useEffect, useRef } from "react";
import { Star } from "lucide-react";
import { loadGsap, prefersReducedMotion } from "@/components/motion/load-gsap";

/**
 * Overall rating. When it scrolls into view the number counts up and the stars
 * fill one by one. Only shown once there are real reviews.
 */
export function RatingSummary({ average, count }: { average: number; count: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const numberRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = ref.current;
    const number = numberRef.current;
    if (!root || !number || prefersReducedMotion()) return;
    let cancelled = false;
    let kill = () => {};

    loadGsap()
      .then(({ gsap }) => {
        if (cancelled) return;
        const stars = root.querySelectorAll<SVGElement>("[data-star-fill]");
        const value = { n: 0 };
        gsap.set(stars, { clipPath: "inset(0 100% 0 0)" });
        number.textContent = "0.0";
        const tl = gsap.timeline({
          scrollTrigger: { trigger: root, start: "top 85%", once: true },
          defaults: { ease: "power3.out" },
        });
        tl.to(value, { n: average, duration: 1.6, onUpdate: () => (number.textContent = value.n.toFixed(1)) }, 0);
        stars.forEach((star, i) => {
          const fill = Math.min(1, Math.max(0, average - i));
          tl.to(star, { clipPath: `inset(0 ${100 - fill * 100}% 0 0)`, duration: 0.45 }, 0.2 + i * 0.18);
        });
        kill = () => tl.scrollTrigger?.kill();
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      kill();
    };
  }, [average]);

  return (
    <div ref={ref} className="flex items-center gap-4">
      <span ref={numberRef} className="num font-display text-5xl text-night-ink [font-stretch:125%]">
        {average.toFixed(1)}
      </span>
      <div className="grid gap-1">
        <span className="flex gap-1" role="img" aria-label={`${average.toFixed(1)} out of 5 stars`}>
          {[0, 1, 2, 3, 4].map((i) => {
            const fill = Math.min(1, Math.max(0, average - i));
            return (
              <span key={i} className="relative size-5" aria-hidden>
                <Star className="absolute inset-0 size-5 text-night-muted/60" strokeWidth={1.5} />
                <Star
                  data-star-fill=""
                  className="absolute inset-0 size-5 fill-star text-star"
                  strokeWidth={1.5}
                  style={{ clipPath: `inset(0 ${100 - fill * 100}% 0 0)` }}
                />
              </span>
            );
          })}
        </span>
        <span className="text-sm text-night-muted">
          From {count} {count === 1 ? "review" : "reviews"}
        </span>
      </div>
    </div>
  );
}
