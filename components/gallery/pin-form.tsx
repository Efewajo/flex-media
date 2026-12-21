"use client";

import { useActionState, useId } from "react";
import { unlockGallery, type UnlockState } from "@/app/g/[slug]/actions";
import { pillClass } from "@/components/ui/pill";

export function PinForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState<UnlockState, FormData>(unlockGallery, {});
  const hintId = useId();
  const errorId = useId();

  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="slug" value={slug} />
      <label htmlFor="gallery-pin" className="text-sm font-medium">
        Gallery PIN
      </label>
      <p id={hintId} className="-mt-1 text-sm text-muted">
        It&apos;s in the message we sent with this link.
      </p>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <input
          id="gallery-pin"
          name="pin"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={8}
          required
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? `${errorId} ${hintId}` : hintId}
          className="num min-h-14 w-full min-w-0 rounded-full border border-rule-2 bg-paper px-6 text-center font-display text-2xl tracking-[0.35em] text-ink transition-[border-color,box-shadow] duration-[var(--dur-short)] placeholder:text-muted hover:border-ink focus-visible:border-ink focus-visible:shadow-[0_0_0_4px_rgb(22_23_26/0.08)] focus-visible:outline-none aria-[invalid=true]:border-error sm:text-left"
        />
        <button type="submit" disabled={pending} className={pillClass("grad", "min-h-14 px-8")}>
          {pending ? "Checking" : "Open gallery"}
        </button>
      </div>
      <p id={errorId} role="alert" className="min-h-6 text-sm text-error">
        {state.error ?? ""}
      </p>
    </form>
  );
}
