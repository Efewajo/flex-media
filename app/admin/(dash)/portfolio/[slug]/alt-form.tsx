"use client";

import { useActionState, useId } from "react";
import { savePhotoAlt, type FormState } from "../actions";

/** Edit the photo's description (alt text), read out by screen readers. Saves on Enter or the Save button. */
export function AltForm({ slug, photoId, alt, n }: { slug: string; photoId: string; alt: string; n: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(savePhotoAlt, {});
  const id = useId();
  return (
    <form action={action} className="grid gap-1">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="photoId" value={photoId} />
      <label htmlFor={id} className="text-xs text-muted">
        Description of photo {n}
      </label>
      <div className="flex gap-1">
        <input
          id={id}
          name="alt"
          defaultValue={alt}
          maxLength={300}
          required
          className="min-h-9 w-full min-w-0 rounded-[10px] border border-rule-2 bg-white px-2.5 text-sm focus-visible:border-ink focus-visible:outline-none"
        />
        <button type="submit" disabled={pending} className="min-h-9 shrink-0 rounded-[10px] bg-paper-2 px-3 text-sm font-medium hover:bg-rule disabled:opacity-50">
          {pending ? "…" : "Save"}
        </button>
      </div>
      {state.error || state.message ? (
        <p role={state.error ? "alert" : "status"} className={`text-xs ${state.error ? "text-error" : "text-muted"}`}>
          {state.error ?? state.message}
        </p>
      ) : null}
    </form>
  );
}
