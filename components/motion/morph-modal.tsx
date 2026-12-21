"use client";

import { useRef, type ReactNode, type RefObject } from "react";
import { AnimatePresence, m, useIsPresent } from "motion/react";
import { X } from "lucide-react";
import { useDialog } from "./use-dialog";
import { BodyPortal } from "./body-portal";
import { smoothEase } from "./motion-provider";

/**
 * A centred modal that grows out of the pill that opened it: the pill and the
 * modal share a Motion `layoutId`, so the pill's shape morphs into the panel
 * and back into the pill on close.
 */
export function MorphModal({
  open,
  layoutId,
  onClose,
  labelledBy,
  returnTo,
  children,
  className = "",
  zIndex = "var(--z-modal-2)",
}: {
  open: boolean;
  layoutId: string;
  onClose: () => void;
  labelledBy: string;
  returnTo?: () => HTMLElement | null;
  children: ReactNode;
  className?: string;
  zIndex?: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  useDialog(panelRef, open, onClose, returnTo);

  return (
    <BodyPortal>
    <AnimatePresence>
      {open ? (
        <ModalLayer key="modal" panelRef={panelRef} layoutId={layoutId} onClose={onClose} labelledBy={labelledBy} className={className} zIndex={zIndex}>
          {children}
        </ModalLayer>
      ) : null}
    </AnimatePresence>
    </BodyPortal>
  );
}

function ModalLayer({
  panelRef,
  layoutId,
  onClose,
  labelledBy,
  className,
  zIndex,
  children,
}: {
  panelRef: RefObject<HTMLDivElement | null>;
  layoutId: string;
  onClose: () => void;
  labelledBy: string;
  className: string;
  zIndex: string;
  children: ReactNode;
}) {
  // While it morphs back into its pill, the closing modal is only a picture:
  // no longer a dialog for screen readers, and clicks pass through to the page.
  const present = useIsPresent();

  return (
    <div
      className={`fixed inset-0 grid place-items-center p-3 sm:p-6 ${present ? "" : "pointer-events-none"}`}
      style={{ zIndex }}
      aria-hidden={present ? undefined : true}
      inert={!present}
    >
      <m.div
        className="absolute inset-0 bg-[rgb(14_15_17/0.45)] backdrop-blur-[6px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.45, ease: smoothEase }}
        onClick={onClose}
      />
      <m.div
        ref={panelRef}
        layoutId={layoutId}
        layout
        role={present ? "dialog" : undefined}
        aria-modal={present ? "true" : undefined}
        aria-labelledby={present ? labelledBy : undefined}
        tabIndex={-1}
        className={`relative max-h-[calc(100svh-1.5rem)] w-full overflow-y-auto overscroll-contain bg-white text-ink shadow-[var(--shadow-float)] outline-none ${className}`}
        style={{ borderRadius: 28 }}
      >
        <m.div
          layout="position"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { delay: 0.18, duration: 0.4, ease: smoothEase } }}
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
        >
          <button type="button" onClick={onClose} className="icon-btn absolute right-3 top-3 z-10 hover:bg-paper-2">
            <X aria-hidden className="size-5" strokeWidth={1.6} />
            <span className="visually-hidden">Close</span>
          </button>
          {children}
        </m.div>
      </m.div>
    </div>
  );
}
