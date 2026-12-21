"use client";

import { useEffect, useRef } from "react";
import { loadGsap, prefersReducedMotion } from "./load-gsap";

// Organic shapes in a 200×200 box. Each blob slowly morphs through all of them.
const SHAPES = [
  "M146.6,47.3C162.1,62.5,170.4,84.7,168.2,105.6C166,126.5,153.3,146.1,135.2,158.9C117.1,171.7,93.6,177.7,72.6,171C51.6,164.3,33.1,144.9,27.4,123C21.7,101.1,28.8,76.7,42.6,59.6C56.4,42.5,76.9,32.7,97.9,31.2C118.9,29.7,131.1,32.1,146.6,47.3Z",
  "M152.4,52.8C165.4,70.4,166.4,96.2,159.1,118.8C151.8,141.4,136.2,160.8,115.2,168.3C94.2,175.8,67.8,171.4,50.3,156.6C32.8,141.8,24.2,116.6,26.6,93.4C29,70.2,42.4,49,60.9,37.6C79.4,26.2,103,24.6,121.5,30.4C140,36.2,139.4,35.2,152.4,52.8Z",
  "M139.8,40.9C158.6,51.4,176.7,68.8,177.3,87.7C177.9,106.6,161,127,142.5,142.9C124,158.8,103.9,170.2,82.8,169.1C61.7,168,39.6,154.4,31.1,134.9C22.6,115.4,27.7,90,38.6,69.6C49.5,49.2,66.2,33.8,85.3,29.5C104.4,25.2,121,30.4,139.8,40.9Z",
  "M150.9,61.2C160.1,78.3,157.3,101.5,149.3,121.9C141.3,142.3,128.1,159.9,109.6,166.7C91.1,173.5,67.3,169.5,49.9,156.7C32.5,143.9,21.5,122.3,23.6,101.6C25.7,80.9,40.9,61.1,58.6,46.4C76.3,31.7,96.5,22.1,114.4,26.5C132.3,30.9,141.7,44.1,150.9,61.2Z",
];

/**
 * Soft grey shapes that drift (CSS) and slowly morph from one organic shape to
 * the next (GSAP MorphSVG). Decorative only: hidden from screen readers, paused
 * when off screen, and still for visitors who prefer reduced motion.
 */
export function MorphBlobs({ className = "" }: { className?: string }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReducedMotion()) return;

    let cancelled = false;
    let timelines: gsap.core.Timeline[] = [];
    let observer: IntersectionObserver | undefined;

    loadGsap()
      .then(({ gsap }) => {
        if (cancelled) return;
        const paths = Array.from(root.querySelectorAll<SVGPathElement>("path"));
        timelines = paths.map((path, i) => {
          const tl = gsap.timeline({ repeat: -1, delay: i * 1.3 });
          const order = SHAPES.map((_, s) => SHAPES[(s + i + 1) % SHAPES.length]);
          order.forEach((shape) => tl.to(path, { morphSVG: shape, duration: 7 + i * 1.5, ease: "sine.inOut" }));
          return tl;
        });
        observer = new IntersectionObserver(([entry]) => {
          timelines.forEach((tl) => (entry.isIntersecting ? tl.play() : tl.pause()));
        });
        observer.observe(root);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      observer?.disconnect();
      timelines.forEach((tl) => tl.kill());
    };
  }, []);

  return (
    <div ref={rootRef} className={`blobs ${className}`} aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <svg key={i} viewBox="0 0 200 200" className="blob">
          <path d={SHAPES[i]} fill="currentColor" />
        </svg>
      ))}
    </div>
  );
}
