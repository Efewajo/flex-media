"use client";

import { useEffect } from "react";
import { hasFinePointer, afterIntro, loadGsap, prefersReducedMotion, revealAllNow } from "./load-gsap";

/**
 * One per page. Finds marked elements and gives them their scroll motion:
 *
 *   data-reveal="card"   clip-path morph from a rounded inset to the full card (staggered)
 *   data-reveal="photo"  clip-path morph from a small pill shape to the full photo
 *   data-reveal="rise"   soft fade and rise
 *   data-panel="top|bottom"  big corners flatter while entering, fully round once in place
 *   data-parallax="N"    drifts N% of its height while its section scrolls past
 *   data-magnetic        leans gently towards the cursor (mouse and trackpad only)
 *
 * Elements added later (e.g. "Load more") are picked up automatically.
 * With reduced motion nothing loads and everything simply shows.
 */
export function ScrollEffects() {
  useEffect(() => {
    if (prefersReducedMotion()) return;

    let cancelled = false;
    const cleanups: Array<() => void> = [];
    const seen = new WeakSet<Element>();

    afterIntro()
      .then(loadGsap)
      .then(({ gsap, ScrollTrigger }) => {
        if (cancelled) return;
        const fine = hasFinePointer();
        let added = 0;

        const reveal = (selector: string, from: gsap.TweenVars, to: gsap.TweenVars) => {
          const fresh = Array.from(document.querySelectorAll<HTMLElement>(selector)).filter((el) => !seen.has(el));
          if (!fresh.length) return;
          fresh.forEach((el) => seen.add(el));
          added += fresh.length;
          const triggers = ScrollTrigger.batch(fresh, {
            start: "top 92%",
            once: true,
            onEnter: (batch) => {
              gsap.fromTo(batch, from, {
                ...to,
                stagger: 0.09,
                overwrite: true,
                onStart() {
                  batch.forEach((el) => el.setAttribute("data-shown", ""));
                },
                onComplete() {
                  gsap.set(batch, { clearProps: "clipPath,opacity,transform" });
                },
              });
            },
          });
          cleanups.push(() => triggers.forEach((t) => t.kill()));
        };

        /** Returns how many new elements it wired up. */
        const scan = () => {
          added = 0;
          reveal(
            '[data-reveal="card"]',
            { clipPath: "inset(16% 12% 16% 12% round 40px)", opacity: 0 },
            { clipPath: "inset(0% 0% 0% 0% round 12px)", opacity: 1, duration: 1.2, ease: "expo.out" },
          );
          reveal(
            '[data-reveal="photo"]',
            { clipPath: "inset(32% 30% 32% 30% round 999px)", opacity: 0 },
            { clipPath: "inset(0% 0% 0% 0% round 12px)", opacity: 1, duration: 1.25, ease: "expo.out" },
          );
          reveal('[data-reveal="rise"]', { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: "power3.out" });

          document.querySelectorAll<HTMLElement>("[data-panel]").forEach((el) => {
            if (seen.has(el)) return;
            seen.add(el);
            added += 1;
            const edge = el.dataset.panel === "bottom" ? "bottom" : "top";
            const tween = gsap.fromTo(
              el,
              { "--k": 0.12 },
              {
                "--k": 1,
                ease: "none",
                scrollTrigger: { trigger: el, start: `${edge} bottom`, end: `${edge} 58%`, scrub: 0.8 },
              },
            );
            cleanups.push(() => tween.scrollTrigger?.kill());
          });

          document.querySelectorAll<HTMLElement>("[data-parallax]").forEach((el) => {
            if (seen.has(el)) return;
            seen.add(el);
            added += 1;
            const amount = Number(el.dataset.parallax) || 12;
            const tween = gsap.to(el, {
              yPercent: amount,
              ease: "none",
              scrollTrigger: { trigger: el.parentElement ?? el, start: "top top", end: "bottom top", scrub: 0.6 },
            });
            cleanups.push(() => tween.scrollTrigger?.kill());
          });

          if (fine) {
            document.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((el) => {
              if (seen.has(el)) return;
              seen.add(el);
              const toX = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3.out" });
              const toY = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3.out" });
              const move = (e: PointerEvent) => {
                const r = el.getBoundingClientRect();
                toX(((e.clientX - (r.left + r.width / 2)) / r.width) * 14);
                toY(((e.clientY - (r.top + r.height / 2)) / r.height) * 10);
              };
              const leave = () => {
                toX(0);
                toY(0);
              };
              el.addEventListener("pointermove", move);
              el.addEventListener("pointerleave", leave);
              cleanups.push(() => {
                el.removeEventListener("pointermove", move);
                el.removeEventListener("pointerleave", leave);
              });
            });
          }
          return added;
        };

        scan();
        ScrollTrigger.refresh();

        // Pick up elements that arrive later, and re-measure when layout settles.
        let frame = 0;
        const observer = new MutationObserver(() => {
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(() => {
            if (scan() > 0) ScrollTrigger.refresh();
          });
        });
        observer.observe(document.body, { childList: true, subtree: true });
        cleanups.push(() => {
          observer.disconnect();
          cancelAnimationFrame(frame);
        });
      })
      .catch(revealAllNow);

    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return null;
}
