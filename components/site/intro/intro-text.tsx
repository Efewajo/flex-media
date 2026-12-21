"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { m } from "motion/react";
import { smoothEase } from "@/components/motion/motion-provider";

/**
 * The welcome paragraph, cut to three lines with a "see more" toggle that
 * opens it with a smooth height morph. Before the script runs (and without
 * JavaScript) CSS line-clamp keeps it to three lines.
 */
export function IntroText({ children }: { children: ReactNode }) {
  const textRef = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState<{ full: number; short: number } | null>(null);
  const id = useId();

  useLayoutEffect(() => {
    const p = textRef.current;
    if (!p) return;
    const measure = () => {
      const lineHeight = parseFloat(getComputedStyle(p).lineHeight);
      setSize({ full: p.scrollHeight, short: Math.round(lineHeight * 3) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(p);
    return () => ro.disconnect();
  }, []);

  const overflowing = size ? size.full > size.short + 2 : true;

  return (
    <div className="grid justify-items-center gap-3">
      <m.div
        id={id}
        className="overflow-hidden"
        initial={false}
        animate={size ? { height: open || !overflowing ? size.full : size.short } : undefined}
        transition={{ duration: 0.75, ease: smoothEase }}
      >
        <p ref={textRef} className={`lead mx-auto max-w-[46ch] text-center text-ink-2 ${size ? "" : "line-clamp-3"}`}>
          {children}
        </p>
      </m.div>
      {overflowing ? (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((v) => !v)}
          className="rounded-full px-3 py-2 text-sm font-medium underline decoration-rule-2 underline-offset-[0.3em] transition-colors hover:decoration-ink"
        >
          {open ? "See less" : "See more"}
        </button>
      ) : null}
    </div>
  );
}
