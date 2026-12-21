"use client";

import type { ReactNode } from "react";
import { m } from "motion/react";

/**
 * A pill that morphs into a <MorphModal> with the same `layoutId`. While its
 * modal is open, an invisible copy holds its place in the layout.
 */
export function MorphTrigger({
  layoutId,
  active,
  onOpen,
  className = "",
  children,
  label,
}: {
  layoutId: string;
  active: boolean;
  onOpen: () => void;
  className?: string;
  children: ReactNode;
  /** Accessible name, when the visible text alone isn't clear enough. */
  label?: string;
}) {
  if (active) {
    return (
      <span aria-hidden="true" className={`${className} invisible`}>
        {children}
      </span>
    );
  }
  return (
    <m.button
      type="button"
      layoutId={layoutId}
      data-morph-id={layoutId}
      aria-haspopup="dialog"
      aria-label={label}
      onClick={onOpen}
      className={className}
      style={{ borderRadius: 999 }}
    >
      <m.span layout="position" className="inline-flex items-center gap-2">
        {children}
      </m.span>
    </m.button>
  );
}

export function findMorphTrigger(layoutId: string) {
  return document.querySelector<HTMLElement>(`[data-morph-id="${CSS.escape(layoutId)}"]`);
}
