"use client";

import type { ReactNode } from "react";
import { LazyMotion, MotionConfig } from "motion/react";

const loadFeatures = () => import("./motion-features").then((mod) => mod.default);

/** Smooth, slightly soft spring used by every Motion morph unless overridden. */
export const smoothSpring = { type: "spring", stiffness: 210, damping: 30, mass: 1 } as const;
export const smoothEase = [0.22, 1, 0.36, 1] as const;

/**
 * Motion setup. `reducedMotion="user"` turns transform and layout animations
 * off for visitors who ask for less motion; opacity fades still run.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user" transition={smoothSpring}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
