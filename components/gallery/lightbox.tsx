"use client";

import Image from "next/image";
import { isSignedUrl } from "@/lib/image";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { AnimatePresence, m, useAnimate, usePresence, type PanInfo } from "motion/react";
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, X } from "lucide-react";
import type { Photo } from "@/lib/types";
import { useDialog } from "@/components/motion/use-dialog";
import { smoothEase } from "@/components/motion/motion-provider";
import { prefersReducedMotion } from "@/components/motion/load-gsap";
import { BodyPortal } from "@/components/motion/body-portal";

/** The grid card for a photo carries data-photo-card={photo.id}; the lightbox morphs from and back into it. */
export function findPhotoCard(id: string) {
  return document.querySelector<HTMLElement>(`[data-photo-card="${CSS.escape(id)}"]`);
}

const CARD_RADIUS = 12;

/**
 * Where the fitted photo element must start (or end) so it looks exactly like
 * the grid card: scaled evenly to cover the card, then cropped to the card with
 * a rounded clip-path. Even scaling means the photo never stretches.
 */
function cardPose(el: HTMLElement, card: HTMLElement) {
  const e = el.getBoundingClientRect();
  const c = card.getBoundingClientRect();
  if (!e.width || !e.height || !c.width || !c.height) return null;
  const s = Math.max(c.width / e.width, c.height / e.height);
  const insetX = Math.max(0, (e.width - c.width / s) / 2);
  const insetY = Math.max(0, (e.height - c.height / s) / 2);
  return {
    x: c.left + c.width / 2 - (e.left + e.width / 2),
    y: c.top + c.height / 2 - (e.top + e.height / 2),
    scale: s,
    clipPath: `inset(${insetY}px ${insetX}px ${insetY}px ${insetX}px round ${CARD_RADIUS / s}px)`,
  };
}

const REST_CLIP = `inset(0px 0px 0px 0px round ${CARD_RADIUS}px)`;
const MORPH = { type: "spring", stiffness: 190, damping: 28, mass: 1 } as const;

function subscribeFullscreen(cb: () => void) {
  document.addEventListener("fullscreenchange", cb);
  return () => document.removeEventListener("fullscreenchange", cb);
}

/**
 * Photo viewer as a sheet with rounded top corners. The tapped card morphs into
 * the photo and back into its grid spot on close. Swipe left/right with drag
 * physics, drag down to close, arrow keys and Esc on a keyboard.
 */
export function Lightbox({
  photos,
  index,
  onIndexChange,
  label = "Photo viewer",
  renderAction,
}: {
  photos: Photo[];
  index: number | null;
  onIndexChange: (index: number | null) => void;
  label?: string;
  renderAction?: (photo: Photo) => ReactNode;
}) {
  return (
    <BodyPortal>
    <AnimatePresence>
      {index !== null && photos[index] ? (
        <Sheet key="sheet" photos={photos} index={index} onIndexChange={onIndexChange} label={label} renderAction={renderAction} />
      ) : null}
    </AnimatePresence>
    </BodyPortal>
  );
}

function Sheet({
  photos,
  index,
  onIndexChange,
  label,
  renderAction,
}: {
  photos: Photo[];
  index: number;
  onIndexChange: (index: number | null) => void;
  label: string;
  renderAction?: (photo: Photo) => ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const fitRef = useRef<HTMLDivElement | null>(null);
  const [isPresent, safeToRemove] = usePresence();
  const [direction, setDirection] = useState(0);
  const [openedAt] = useState(index);
  const photo = photos[index];
  const close = useCallback(() => onIndexChange(null), [onIndexChange]);

  useDialog(rootRef, isPresent, close,() => findPhotoCard(photo.id)?.querySelector("button") ?? findPhotoCard(photo.id));

  const go = useCallback(
    (delta: number) => {
      const next = index + delta;
      if (next < 0 || next >= photos.length) return;
      setDirection(delta);
      onIndexChange(next);
    },
    [index, photos.length, onIndexChange],
  );

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      // Only while focus is in the viewer (not, say, in the booking form opened from it).
      if (!rootRef.current?.contains(document.activeElement)) return;
      if (event.key === "ArrowRight") go(1);
      else if (event.key === "ArrowLeft") go(-1);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [go]);

  // Closing: morph the photo back into its card (scrolled into view first), then unmount.
  const [, animateExit] = useAnimate();
  useEffect(() => {
    if (isPresent) return;
    const el = fitRef.current;
    const card = findPhotoCard(photo.id);
    const finish = () => safeToRemove?.();
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    if (!el || !card || prefersReducedMotion()) {
      if (el) animateExit(el, { opacity: 0 }, { duration: 0.25 }).then(finish);
      else finish();
      return;
    }
    card.scrollIntoView({ block: "nearest", behavior: "instant" });
    const pose = cardPose(el, card);
    if (!pose) {
      finish();
      return;
    }
    animateExit(el, { x: pose.x, y: pose.y, scale: pose.scale, clipPath: pose.clipPath }, MORPH).then(finish);
  }, [isPresent, photo.id, safeToRemove, animateExit]);

  const fullscreenOk = useSyncExternalStore(
    () => () => {},
    () => Boolean(document.fullscreenEnabled),
    () => false,
  );
  const isFullscreen = useSyncExternalStore(
    subscribeFullscreen,
    () => Boolean(document.fullscreenElement),
    () => false,
  );

  function toggleFullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void rootRef.current?.requestFullscreen().catch(() => {});
  }

  function onDragEnd(_: unknown, info: PanInfo) {
    const { offset, velocity } = info;
    if (offset.y > 120 || velocity.y > 700) close();
    else if (offset.x < -80 || velocity.x < -500) go(1);
    else if (offset.x > 80 || velocity.x > 500) go(-1);
  }

  const chrome = {
    initial: { opacity: 0 },
    animate: { opacity: 1, transition: { duration: 0.4, ease: smoothEase } },
    exit: { opacity: 0, transition: { duration: 0.35, ease: smoothEase } },
  };

  return (
    <div
      ref={rootRef}
      role={isPresent ? "dialog" : undefined}
      aria-modal={isPresent ? "true" : undefined}
      aria-label={isPresent ? label : undefined}
      aria-hidden={isPresent ? undefined : true}
      inert={!isPresent}
      data-theme="night"
      className={`fixed inset-0 z-[var(--z-modal)] text-night-ink ${isPresent ? "" : "pointer-events-none"}`}
    >
      <m.div {...chrome} className="absolute inset-0 bg-[rgb(14_15_17/0.92)] backdrop-blur-md" onClick={close} />

      <m.div
        {...chrome}
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0, transition: { duration: 0.55, ease: smoothEase } }}
        exit={{ opacity: 0, y: 40, transition: { duration: 0.35, ease: smoothEase } }}
        className="pointer-events-none absolute inset-x-0 bottom-0 top-[max(0.75rem,env(safe-area-inset-top))] rounded-t-[var(--radius-sheet)] bg-night-2 md:inset-x-6 md:top-6"
      />

      {/* Top row: close, counter with arrows, fullscreen */}
      <m.div {...chrome} className="absolute inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] flex h-16 items-center justify-between px-3 md:inset-x-6 md:top-6 md:px-5">
        <button type="button" onClick={close} className="icon-btn bg-white/8 hover:bg-white/16">
          <X aria-hidden className="size-5" strokeWidth={1.7} />
          <span className="visually-hidden">Close</span>
        </button>

        <div className="flex items-center gap-1">
          <button type="button" onClick={() => go(-1)} disabled={index === 0} className="icon-btn hover:bg-white/10">
            <ChevronLeft aria-hidden className="size-5" strokeWidth={1.7} />
            <span className="visually-hidden">Previous photo</span>
          </button>
          <p className="num flex min-w-20 items-center justify-center gap-1.5 text-sm text-night-muted">
            <RollingNumber value={index + 1} direction={direction} />
            <span aria-hidden>/</span>
            <span aria-hidden>{photos.length}</span>
            <span className="visually-hidden" aria-live="polite">
              Photo {index + 1} of {photos.length}
            </span>
          </p>
          <button type="button" onClick={() => go(1)} disabled={index === photos.length - 1} className="icon-btn hover:bg-white/10">
            <ChevronRight aria-hidden className="size-5" strokeWidth={1.7} />
            <span className="visually-hidden">Next photo</span>
          </button>
        </div>

        {fullscreenOk ? (
          <button type="button" onClick={toggleFullscreen} className="icon-btn bg-white/8 hover:bg-white/16">
            {isFullscreen ? <Minimize2 aria-hidden className="size-5" strokeWidth={1.7} /> : <Maximize2 aria-hidden className="size-5" strokeWidth={1.7} />}
            <span className="visually-hidden">{isFullscreen ? "Exit full screen" : "Full screen"}</span>
          </button>
        ) : (
          <span className="size-11" aria-hidden />
        )}
      </m.div>

      {/* The photo stage. Not faded with the sheet, so the morphing photo stays solid. */}
      <m.div
        drag
        dragDirectionLock
        dragSnapToOrigin
        dragElastic={0.45}
        onDragEnd={onDragEnd}
        className="stage absolute inset-x-3 bottom-[calc(6rem+env(safe-area-inset-bottom))] top-[calc(max(0.75rem,env(safe-area-inset-top))+4.5rem)] touch-none select-none md:inset-x-16 md:top-[6.5rem]"
      >
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <Slide
            key={photo.id}
            photo={photo}
            direction={direction}
            morphFrom={index === openedAt ? photo.id : null}
            fitRef={fitRef}
          />
        </AnimatePresence>
      </m.div>

      {/* Sticky action at the bottom: "Book …" on the portfolio, "Download" in client galleries */}
      {renderAction ? (
        <m.div
          {...chrome}
          className="absolute inset-x-0 bottom-0 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3"
        >
          {renderAction(photo)}
        </m.div>
      ) : null}
    </div>
  );
}

function Slide({
  photo,
  direction,
  morphFrom,
  fitRef,
}: {
  photo: Photo;
  direction: number;
  morphFrom: string | null;
  fitRef: React.RefObject<HTMLDivElement | null>;
}) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [loaded, setLoaded] = useState(false);
  const ratio = photo.width / photo.height;

  // Opening: start exactly on the tapped card, then morph into place.
  useLayoutEffect(() => {
    const el = scope.current;
    if (!el) return;
    fitRef.current = el;
    if (!morphFrom) return;
    const card = findPhotoCard(morphFrom);
    if (!card || prefersReducedMotion()) {
      animate(el, { opacity: [0, 1] }, { duration: 0.3 });
      return;
    }
    const pose = cardPose(el, card);
    if (!pose) return;
    animate(
      el,
      { x: [pose.x, 0], y: [pose.y, 0], scale: [pose.scale, 1], clipPath: [pose.clipPath, REST_CLIP] },
      MORPH,
    );
    // Run once, on the first photo shown.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <m.div
      custom={direction}
      variants={{
        enter: (d: number) => ({ x: `${d * 60}%`, opacity: 0 }),
        center: { x: 0, opacity: 1 },
        exit: (d: number) => ({ x: `${d * -60}%`, opacity: 0 }),
      }}
      initial="enter"
      animate="center"
      exit="exit"
      transition={{ x: { type: "spring", stiffness: 260, damping: 32 }, opacity: { duration: 0.3 } }}
      className="absolute inset-0 grid place-items-center"
    >
      <div
        ref={scope}
        className="stage-fit relative overflow-hidden bg-night-3"
        style={{ "--r": ratio.toFixed(4), clipPath: REST_CLIP } as CSSProperties}
      >
        {/* The grid thumbnail is already loaded: show it at once, then sharpen. */}
        <Image src={photo.thumbUrl} unoptimized={isSignedUrl(photo.thumbUrl)} alt="" fill sizes="50vw" quality={60} draggable={false} className="object-cover" />
        <Image
          src={photo.webUrl}
          unoptimized={isSignedUrl(photo.webUrl)}
          alt={photo.alt}
          fill
          sizes="100vw"
          quality={75}
          loading="eager"
          draggable={false}
          onLoad={() => setLoaded(true)}
          className={`object-cover transition-opacity duration-[var(--dur-long)] ease-[var(--ease-smooth)] ${loaded ? "opacity-100" : "opacity-0"}`}
        />
      </div>
    </m.div>
  );
}

function RollingNumber({ value, direction }: { value: number; direction: number }) {
  const d = direction >= 0 ? 1 : -1;
  return (
    <span aria-hidden className="relative inline-grid h-5 min-w-[2ch] overflow-hidden text-right text-night-ink">
      <AnimatePresence initial={false} custom={d}>
        <m.span
          key={value}
          custom={d}
          variants={{
            enter: (dir: number) => ({ y: `${dir * 100}%`, opacity: 0 }),
            center: { y: "0%", opacity: 1 },
            exit: (dir: number) => ({ y: `${dir * -100}%`, opacity: 0 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.4, ease: smoothEase }}
          className="[grid-area:1/1] leading-5"
        >
          {value}
        </m.span>
      </AnimatePresence>
    </span>
  );
}
