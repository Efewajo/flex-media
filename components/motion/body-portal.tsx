"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

const noop = () => () => {};

/**
 * Renders overlays (lightbox, modals) at the end of <body>, outside any panel
 * that creates its own stacking context, so they always sit above the page
 * and the floating top bar. Renders nothing on the server.
 */
export function BodyPortal({ children }: { children: ReactNode }) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  return mounted ? createPortal(children, document.body) : null;
}
