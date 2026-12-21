"use client";

import { useEffect, useRef } from "react";
import { loadGsap, prefersReducedMotion } from "@/components/motion/load-gsap";

const INTERVAL = 3000;

/**
 * One word in the welcome line that morphs between the kinds of shoot: the old
 * letters blur and lift away, the new ones settle in one after another.
 * Screen readers get the full list once instead of a changing word.
 * With reduced motion the word simply swaps.
 */
export function CyclingWord({ words }: { words: string[] }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || words.length < 2) return;

    let index = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;
    let visible = true;

    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    io.observe(el);

    const schedule = (fn: () => void) => {
      timer = setTimeout(() => {
        if (cancelled) return;
        if (!visible || document.hidden) schedule(fn);
        else fn();
      }, INTERVAL);
    };

    if (prefersReducedMotion()) {
      const swap = () => {
        index = (index + 1) % words.length;
        el.textContent = words[index];
        schedule(swap);
      };
      schedule(swap);
    } else {
      loadGsap()
        .then(({ gsap, SplitText }) => {
          if (cancelled) return;
          const step = () => {
            const out = SplitText.create(el, { type: "chars", aria: "none" });
            gsap.to(out.chars, {
              opacity: 0,
              yPercent: -40,
              filter: "blur(8px)",
              duration: 0.45,
              ease: "power2.in",
              stagger: 0.025,
              onComplete() {
                if (cancelled) return;
                out.revert();
                index = (index + 1) % words.length;
                el.textContent = words[index];
                const into = SplitText.create(el, { type: "chars", aria: "none" });
                gsap.from(into.chars, {
                  opacity: 0,
                  yPercent: 40,
                  filter: "blur(8px)",
                  duration: 0.7,
                  ease: "expo.out",
                  stagger: 0.04,
                  onComplete() {
                    into.revert();
                    if (!cancelled) schedule(step);
                  },
                });
              },
            });
          };
          schedule(step);
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      clearTimeout(timer);
      io.disconnect();
    };
  }, [words]);

  return (
    <>
      <span ref={ref} aria-hidden="true" className="inline-block whitespace-nowrap font-medium text-ink">
        {words[0]}
      </span>
      <span className="visually-hidden">{words.join(", ")}</span>
    </>
  );
}
