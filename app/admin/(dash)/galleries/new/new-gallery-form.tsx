"use client";

import { useActionState } from "react";
import { Field, Input } from "@/components/ui/field";
import { FormMessage, SubmitButton } from "@/components/admin/form-bits";
import { createGalleryAction, type FormState } from "../actions";

export function NewGalleryForm({ pin, today, closes }: { pin: string; today: string; closes: string }) {
  const [state, action] = useActionState<FormState, FormData>(createGalleryAction, {});
  return (
    <form action={action} className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Client's name" htmlFor="g-client">
          <Input id="g-client" name="clientName" required maxLength={120} placeholder="Ada Okafor" />
        </Field>
        <Field label="Event" htmlFor="g-event" hint="Shown on the gallery, e.g. “Ada & Tunde's wedding”.">
          <Input id="g-event" name="eventName" required maxLength={120} />
        </Field>
        <Field label="Event date" htmlFor="g-date">
          <Input id="g-date" name="eventDate" type="date" required defaultValue={today} />
        </Field>
        <Field label="Gallery closes on" htmlFor="g-expires" hint="Clients can view and download until the end of this day.">
          <Input id="g-expires" name="expiresOn" type="date" required defaultValue={closes} />
        </Field>
      </div>
      <Field
        label="PIN"
        htmlFor="g-pin"
        hint="Write this down: you'll send it to the client with the link. It's stored scrambled, so it can't be shown again, but you can set a new one any time."
      >
        <Input id="g-pin" name="pin" required inputMode="numeric" pattern="\d{4,8}" maxLength={8} defaultValue={pin} className="num max-w-40 text-lg tracking-[0.2em]" />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Creating…" className="justify-self-start px-7">
        Create gallery
      </SubmitButton>
    </form>
  );
}
