"use client";

import { useActionState } from "react";
import type { AdminReview } from "@/lib/admin/records";
import { Field, Input, inputClass } from "@/components/ui/field";
import { FormMessage, SubmitButton } from "@/components/admin/form-bits";
import { saveReviewAction, type FormState } from "./actions";

/** Add a review (no `review`) or edit one. Only publish reviews the client agreed to share. */
export function ReviewForm({ review }: { review?: AdminReview }) {
  const [state, action] = useActionState<FormState, FormData>(saveReviewAction, {});
  const key = review?.id ?? "new";
  // A fresh form after each new review is added.
  const formKey = review ? key : `${key}-${state.saved ?? 0}`;
  return (
    <form key={formKey} action={action} className="grid gap-4">
      {review ? <input type="hidden" name="id" value={review.id} /> : null}
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_140px]">
        <Field label="Client's name" htmlFor={`r-name-${key}`} hint="As they're happy to be shown, e.g. “Ada O.”">
          <Input id={`r-name-${key}`} name="clientName" required maxLength={120} defaultValue={review?.clientName} />
        </Field>
        <Field label="Rating" htmlFor={`r-rating-${key}`}>
          <select id={`r-rating-${key}`} name="rating" defaultValue={review?.rating ?? 5} className={inputClass}>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? "star" : "stars"}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="What they said" htmlFor={`r-quote-${key}`}>
        <textarea id={`r-quote-${key}`} name="quote" required rows={4} maxLength={1200} defaultValue={review?.quote} className={`${inputClass} resize-y`} />
      </Field>
      <Field label="Tags" htmlFor={`r-tags-${key}`} optional hint="Short and separated by commas, e.g. Fast delivery, Wedding.">
        <Input id={`r-tags-${key}`} name="tags" defaultValue={review?.tags.join(", ")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Projects with you" htmlFor={`r-projects-${key}`} optional>
          <Input id={`r-projects-${key}`} name="projectCount" inputMode="numeric" defaultValue={review?.projectCount ?? ""} className="num" />
        </Field>
        <Field label="Client since" htmlFor={`r-since-${key}`} optional>
          <Input id={`r-since-${key}`} name="clientSince" type="month" defaultValue={review?.clientSince ?? ""} />
        </Field>
        <Field label="Order" htmlFor={`r-sort-${key}`} hint="Lower shows first.">
          <Input id={`r-sort-${key}`} name="sort" type="number" defaultValue={review?.sort ?? 0} className="num" />
        </Field>
      </div>
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" name="published" defaultChecked={review?.published ?? true} className="size-5 accent-[var(--color-ink)]" />
        Show on the site (the client agreed)
      </label>
      <FormMessage state={state} />
      <SubmitButton className="justify-self-start px-6">{review ? "Save changes" : "Add review"}</SubmitButton>
    </form>
  );
}
