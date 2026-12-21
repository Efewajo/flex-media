"use client";

import { useEffect, useRef, type RefObject } from "react";

/** Open dialogs, top-most last. Only the top one reacts to keys. */
const stack: symbol[] = [];

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Modal behaviour for a custom dialog element: moves focus in, keeps Tab inside,
 * closes on Esc, locks page scroll, and returns focus when it closes.
 * `returnTo` finds the element to focus afterwards (the trigger may have been
 * re-mounted by a morph, so it is looked up again rather than remembered).
 */
export function useDialog(
  ref: RefObject<HTMLElement | null>,
  open: boolean,
  onClose: () => void,
  returnTo?: () => HTMLElement | null,
) {
  const onCloseRef = useRef(onClose);
  const returnToRef = useRef(returnTo);
  useEffect(() => {
    onCloseRef.current = onClose;
    returnToRef.current = returnTo;
  });

  useEffect(() => {
    if (!open) return;
    const id = Symbol("dialog");
    stack.push(id);
    document.documentElement.classList.add("modal-open");
    const previous = document.activeElement as HTMLElement | null;

    const focusFirst = requestAnimationFrame(() => {
      const node = ref.current;
      if (!node) return;
      const target = node.querySelector<HTMLElement>("[data-autofocus]") ?? node.querySelector<HTMLElement>(FOCUSABLE) ?? node;
      target.focus({ preventScroll: true });
    });

    function onKeyDown(event: KeyboardEvent) {
      if (stack[stack.length - 1] !== id) return;
      const node = ref.current;
      if (!node) return;
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!items.length) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !node.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !node.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(focusFirst);
      document.removeEventListener("keydown", onKeyDown);
      const at = stack.indexOf(id);
      if (at !== -1) stack.splice(at, 1);
      if (!stack.length) document.documentElement.classList.remove("modal-open");
      // Wait a frame so a morphing trigger has re-mounted before focusing it.
      requestAnimationFrame(() => {
        const target = returnToRef.current?.() ?? (previous?.isConnected ? previous : null);
        target?.focus({ preventScroll: true });
      });
    };
  }, [open, ref]);
}
