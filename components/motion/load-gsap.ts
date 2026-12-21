"use client";

/**
 * GSAP is loaded after the page has appeared (dynamic import), and never for
 * visitors who prefer reduced motion. Every caller shares one load.
 */

declare global {
  interface Window {
    __fmMotion?: boolean;
  }
}

type Core = typeof import("gsap").gsap;

export type GsapKit = {
  gsap: Core;
  ScrollTrigger: typeof import("gsap/ScrollTrigger").ScrollTrigger;
  SplitText: typeof import("gsap/SplitText").SplitText;
  MorphSVGPlugin: typeof import("gsap/MorphSVGPlugin").MorphSVGPlugin;
};

export type DragKit = {
  gsap: Core;
  Draggable: typeof import("gsap/Draggable").Draggable;
  InertiaPlugin: typeof import("gsap/InertiaPlugin").InertiaPlugin;
};

let kit: Promise<GsapKit> | null = null;
let dragKit: Promise<DragKit> | null = null;

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function hasFinePointer() {
  return typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

export function loadGsap(): Promise<GsapKit> {
  kit ??= Promise.all([
    import("gsap"),
    import("gsap/ScrollTrigger"),
    import("gsap/SplitText"),
    import("gsap/MorphSVGPlugin"),
  ]).then(([{ gsap }, { ScrollTrigger }, { SplitText }, { MorphSVGPlugin }]) => {
    gsap.registerPlugin(ScrollTrigger, SplitText, MorphSVGPlugin);
    window.__fmMotion = true;
    return { gsap, ScrollTrigger, SplitText, MorphSVGPlugin };
  });
  return kit;
}

export function loadDrag(): Promise<DragKit> {
  dragKit ??= Promise.all([import("gsap"), import("gsap/Draggable"), import("gsap/InertiaPlugin")]).then(
    ([{ gsap }, { Draggable }, { InertiaPlugin }]) => {
      gsap.registerPlugin(Draggable, InertiaPlugin);
      return { gsap, Draggable, InertiaPlugin };
    },
  );
  return dragKit;
}

/** If the motion code can't load, show everything that was waiting to be revealed. */
export function revealAllNow() {
  document.documentElement.classList.remove("motion-ok");
}

/**
 * Resolves when the logo intro starts lifting (or at once if it isn't playing),
 * so opening animations play where the visitor can see them.
 */
export function afterIntro(): Promise<void> {
  if (typeof document === "undefined") return Promise.resolve();
  if (!document.documentElement.hasAttribute("data-logo-intro") || !document.querySelector(".logo-intro")) return Promise.resolve();
  return new Promise((resolve) => {
    window.addEventListener("fm:intro-reveal", () => resolve(), { once: true });
    window.setTimeout(resolve, 4000);
  });
}
