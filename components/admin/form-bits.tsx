"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { pillClass, type PillVariant } from "@/components/ui/pill";

/** A submit button that shows it's working while its form is being saved. */
export function SubmitButton({
  children,
  pendingLabel = "Saving…",
  variant = "grad",
  className = "",
}: {
  children: ReactNode;
  pendingLabel?: string;
  variant?: PillVariant;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={pillClass(variant, `min-h-11 ${className}`)}>
      {pending ? pendingLabel : children}
    </button>
  );
}

/** Small text button for row actions ("Set as cover", "Move up"). */
export function SmallSubmit({ children, label, danger = false }: { children: ReactNode; label?: string; danger?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={label}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors disabled:opacity-50 ${
        danger ? "text-error hover:bg-[#fbe9e7]" : "text-ink-2 hover:bg-paper-2"
      }`}
    >
      {children}
    </button>
  );
}

/**
 * A destructive action that asks once more: the first press changes the button
 * to "Yes, delete", the second submits. Resets after a few seconds.
 */
export function ConfirmSubmit({ children, confirmLabel = "Yes, delete", className = "" }: { children: ReactNode; confirmLabel?: string; className?: string }) {
  const [armed, setArmed] = useState(false);
  const { pending } = useFormStatus();
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <button
      type={armed ? "submit" : "button"}
      disabled={pending}
      onClick={() => {
        if (armed) return;
        setArmed(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setArmed(false), 4000);
      }}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors disabled:opacity-50 ${
        armed ? "bg-error text-white" : "text-error hover:bg-[#fbe9e7]"
      } ${className}`}
    >
      {pending ? "Deleting…" : armed ? confirmLabel : children}
    </button>
  );
}

/** Copies text and says so. */
export function CopyButton({ text, children = "Copy", className = "" }: { text: string; children?: ReactNode; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        } catch {
          window.prompt("Copy this:", text);
        }
      }}
      className={pillClass("outline", `min-h-10 px-4 ${className}`)}
    >
      <span aria-live="polite">{copied ? "Copied" : children}</span>
    </button>
  );
}

/** Shows an action's result message. */
export function FormMessage({ state }: { state: { error?: string; message?: string } | undefined | null }) {
  if (!state?.error && !state?.message) return null;
  return (
    <p role={state.error ? "alert" : "status"} className={`text-sm ${state.error ? "text-error" : "text-[#1d5b2c]"}`}>
      {state.error ?? state.message}
    </p>
  );
}
