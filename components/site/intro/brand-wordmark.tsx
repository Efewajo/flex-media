"use client";

import { useEffect, useRef } from "react";
import { afterIntro, loadGsap, prefersReducedMotion } from "@/components/motion/load-gsap";

/**
 * FLEX MEDIA in large gradient letters. On load the letters rise in one by one
 * out of a soft blur (GSAP SplitText); the gradient keeps flowing across them.
 * While split, each letter carries its own slice of the gradient so the whole
 * word still reads as one continuous gradient.
 */
export function BrandWordmark({ text }: { text: string }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      el.setAttribute("data-shown", "");
      return;
    }

    let cancelled = false;
    let revert: (() => void) | undefined;

    afterIntro()
      .then(loadGsap)
      .then(({ gsap, SplitText }) => {
        if (cancelled) return;
        const split = SplitText.create(el, { type: "chars", charsClass: "char", aria: "auto" });
        const box = el.getBoundingClientRect();
        el.style.setProperty("--gw", `${box.width}px`);
        split.chars.forEach((c) => {
          const r = c.getBoundingClientRect();
          (c as HTMLElement).style.setProperty("--cx", `${r.left - box.left}px`);
        });
        el.classList.add("is-split");
        el.setAttribute("data-shown", "");

        const tween = gsap.from(split.chars, {
          yPercent: 55,
          opacity: 0,
          filter: "blur(14px)",
          duration: 1.4,
          ease: "expo.out",
          stagger: 0.065,
          delay: 0.15,
          onComplete() {
            split.revert();
            el.classList.remove("is-split");
          },
        });
        revert = () => {
          tween.kill();
          split.revert();
          el.classList.remove("is-split");
        };
      })
      .catch(() => el.setAttribute("data-shown", ""));

    return () => {
      cancelled = true;
      revert?.();
    };
  }, []);

  return (
    <h1
      ref={ref}
      data-intro=""
      className="text-grad pb-[0.06em] text-center text-[length:var(--text-brand)] leading-[0.92] tracking-[-0.035em] [font-stretch:125%]"
    >
      {text}
    </h1>
  );
}
