"use client";

import { useActionState, useId, useState } from "react";
import { Check, Star } from "lucide-react";
import { MorphModal } from "@/components/motion/morph-modal";
import { Field, Input, inputClass } from "@/components/ui/field";
import { pillClass } from "@/components/ui/pill";
import { sendGalleryReview, type ReviewState } from "@/app/g/[slug]/actions";

const RATING_WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

/**
 * The review a client leaves before their downloads unlock. Opens the first
 * time they tap any Download button. After it's sent, the server reloads the
 * gallery with its download links and this shows a thank-you.
 */
export function ReviewDialog({
  open,
  onClose,
  slug,
  clientName,
  eventName,
}: {
  open: boolean;
  onClose: () => void;
  slug: string;
  clientName: string;
  eventName: string;
}) {
  const [state, action, pending] = useActionState<ReviewState, FormData>(sendGalleryReview, {});
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const id = useId();
  const shown = hover || rating;

  return (
    <MorphModal open={open} layoutId="gallery-review" onClose={onClose} labelledBy={`${id}-title`} className="max-w-[32rem]">
      <div className="px-6 pb-7 pt-8 sm:px-8">
        {state.done ? (
          <div className="grid justify-items-start gap-4" role="status">
            <span className="grid size-12 place-items-center rounded-full bg-[linear-gradient(110deg,var(--color-pill-a),var(--color-pill-b))] text-white">
              <Check aria-hidden className="size-6" strokeWidth={2} />
            </span>
            <h2 id={`${id}-title`} className="text-2xl">
              Thank you!
            </h2>
            <p className="font-light text-ink-2">Your downloads are unlocked. Enjoy your photos.</p>
            <button type="button" onClick={onClose} data-autofocus className={pillClass("grad", "mt-2 min-h-12 px-6")}>
              Back to my photos
            </button>
          </div>
        ) : (
          <>
            <h2 id={`${id}-title`} className="pr-10 text-2xl">
              How did we do?
            </h2>
            <div aria-hidden className="mt-4 h-[2px] w-full rounded-full bg-[linear-gradient(90deg,var(--color-pill-a),var(--color-pill-b),transparent)]" />
            <p className="mt-5 font-light text-ink-2">
              Leave a quick review of your {eventName} photos to unlock your downloads. It only takes a minute.
            </p>

            <form action={action} className="mt-6 grid gap-5">
              <input type="hidden" name="slug" value={slug} />

              <fieldset>
                <legend className="mb-2 text-sm font-medium">Your rating</legend>
                <div className="flex items-center gap-3">
                  <div className="flex" onMouseLeave={() => setHover(0)}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <label
                        key={n}
                        onMouseEnter={() => setHover(n)}
                        className="grid size-11 cursor-pointer place-items-center rounded-full has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-[-2px] has-[:focus-visible]:outline-focus"
                      >
                        <input
                          type="radio"
                          name="rating"
                          value={n}
                          required
                          checked={rating === n}
                          onChange={() => setRating(n)}
                          data-autofocus={n === 1 ? true : undefined}
                          className="visually-hidden"
                        />
                        <Star
                          aria-hidden
                          strokeWidth={1.5}
                          className={`size-8 transition-[color,fill,transform] duration-[var(--dur-short)] ${
                            n <= shown ? "scale-105 fill-current text-star" : "text-rule-2"
                          }`}
                        />
                        <span className="visually-hidden">
                          {n} {n === 1 ? "star" : "stars"}
                        </span>
                      </label>
                    ))}
                  </div>
                  <span aria-hidden className="text-sm text-muted">
                    {RATING_WORDS[shown]}
                  </span>
                </div>
              </fieldset>

              <Field label="Your review" htmlFor={`${id}-quote`} hint="What was it like working with us, and how do you feel about your photos?">
                <textarea id={`${id}-quote`} name="quote" required minLength={10} maxLength={1200} rows={4} className={`${inputClass} resize-y`} />
              </Field>

              <Field label="Your name" htmlFor={`${id}-name`} hint="As you'd like it shown, for example “Ada O.”">
                <Input id={`${id}-name`} name="clientName" required maxLength={120} defaultValue={clientName} autoComplete="name" />
              </Field>

              <label className="flex items-start gap-3 text-sm text-ink-2">
                <input type="checkbox" name="shareOk" defaultChecked className="mt-0.5 size-5 shrink-0 accent-[var(--color-ink)]" />
                Flex Media may share this review on its website.
              </label>

              <p role="alert" aria-live="polite" className="min-h-5 text-sm text-error empty:min-h-0">
                {state.error ?? ""}
              </p>

              <button type="submit" disabled={pending} aria-busy={pending} className={pillClass("grad", "min-h-14 w-full")}>
                {pending ? "Sending…" : "Send review and unlock downloads"}
              </button>
            </form>
          </>
        )}
      </div>
    </MorphModal>
  );
}
