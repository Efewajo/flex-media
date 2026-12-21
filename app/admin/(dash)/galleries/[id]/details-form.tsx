"use client";

import { useActionState } from "react";
import type { AdminGallery } from "@/lib/admin/galleries";
import { Field, Input } from "@/components/ui/field";
import { FormMessage, SubmitButton } from "@/components/admin/form-bits";
import { saveGalleryDetails, type FormState } from "../actions";

export function DetailsForm({ gallery }: { gallery: AdminGallery }) {
  const [state, action] = useActionState<FormState, FormData>(saveGalleryDetails, {});
  const closes = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date(gallery.expiresAt));
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="id" value={gallery.id} />
      <Field label="Client's name" htmlFor="d-client">
        <Input id="d-client" name="clientName" required maxLength={120} defaultValue={gallery.clientName} />
      </Field>
      <Field label="Event" htmlFor="d-event">
        <Input id="d-event" name="eventName" required maxLength={120} defaultValue={gallery.eventName} />
      </Field>
      <Field label="Event date" htmlFor="d-date">
        <Input id="d-date" name="eventDate" type="date" required defaultValue={gallery.eventDate} />
      </Field>
      <Field label="Closes on" htmlFor="d-expires">
        <Input id="d-expires" name="expiresOn" type="date" required defaultValue={closes} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton variant="outline" className="justify-self-start px-6">
        Save details
      </SubmitButton>
    </form>
  );
}
