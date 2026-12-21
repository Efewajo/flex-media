"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import type { Review } from "@/lib/types";
import { loadDrag, prefersReducedMotion } from "@/components/motion/load-gsap";
import { ReviewCard } from "./review-card";

const SPEED = 28; // pixels per second

/**
 * A row of review cards that drifts slowly and loops, and can be dragged or
 * flicked (GSAP Draggable + Inertia). The drift pauses on hover, on keyboard
 * focus, and with the pause button. With reduced motion it stays still and
 * scrolls sideways like a normal list.
 */
export function ReviewRow({ reviews }: { reviews: Review[] }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"static" | "drift">("static");
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track || prefersReducedMotion()) return;

    let cancelled = false;
    let cleanup = () => {};

    loadDrag()
      .then(({ gsap, Draggable }) => {
        if (cancelled) return;
        setMode("drift");

        let offset = 0;
        let held = false; // hovered, focused or being dragged
        const setW = () => track.scrollWidth / 2;
        const wrap = (v: number) => gsap.utils.wrap(-setW(), 0, v);
        const render = () => gsap.set(track, { x: wrap(offset) });

        const proxy = document.createElement("div");
        let start = 0;
        const [draggable] = Draggable.create(proxy, {
          type: "x",
          trigger: viewport,
          inertia: true,
          onPress() {
            held = true;
            start = offset;
            gsap.set(proxy, { x: 0 });
            this.update();
          },
          onDrag() {
            offset = start + this.x;
            render();
          },
          onThrowUpdate() {
            offset = start + this.x;
            render();
          },
          onRelease() {
            if (!this.tween) held = false;
          },
          onThrowComplete() {
            held = false;
          },
        });

        const tick = (_time: number, deltaMs: number) => {
          if (held || pausedRef.current || document.hidden) return;
          offset -= (SPEED * deltaMs) / 1000;
          render();
        };
        gsap.ticker.add(tick);

        const hold = () => (held = true);
        const release = () => {
          if (!draggable.isDragging && !draggable.isThrowing) held = false;
        };
        viewport.addEventListener("pointerenter", hold);
        viewport.addEventListener("pointerleave", release);
        viewport.addEventListener("focusin", hold);
        viewport.addEventListener("focusout", release);

        cleanup = () => {
          gsap.ticker.remove(tick);
          draggable.kill();
          viewport.removeEventListener("pointerenter", hold);
          viewport.removeEventListener("pointerleave", release);
          viewport.removeEventListener("focusin", hold);
          viewport.removeEventListener("focusout", release);
          gsap.set(track, { clearProps: "x" });
        };
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  const drifting = mode === "drift";

  return (
    <div className="grid gap-5">
      <div
        ref={viewportRef}
        className={`no-scrollbar -mx-[var(--gutter)] px-[var(--gutter)] ${drifting ? "cursor-grab overflow-hidden active:cursor-grabbing" : "overflow-x-auto"}`}
      >
        <div ref={trackRef} className="flex w-max gap-4 will-change-transform md:gap-5">
          <ul className="contents">
            {reviews.map((review) => (
              <li key={review.id} className="flex">
                <ReviewCard review={review} />
              </li>
            ))}
          </ul>
          {/* A second copy makes the loop seamless; hidden from assistive tech and the keyboard. */}
          {drifting ? (
            <div aria-hidden="true" inert className="contents">
              {reviews.map((review) => (
                <div key={`copy-${review.id}`} className="flex">
                  <ReviewCard review={review} />
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {drifting ? (
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          className="inline-flex items-center gap-2 justify-self-start rounded-full px-3 py-2 text-sm text-night-muted transition-colors hover:text-night-ink"
        >
          {paused ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />}
          {paused ? "Play reviews" : "Pause reviews"}
        </button>
      ) : null}
    </div>
  );
}
