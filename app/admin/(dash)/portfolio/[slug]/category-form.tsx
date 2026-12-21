"use client";

import { useActionState } from "react";
import type { AdminCategory } from "@/lib/admin/portfolio";
import { Field, Input, inputClass } from "@/components/ui/field";
import { FormMessage, SubmitButton } from "@/components/admin/form-bits";
import { saveCategory, type FormState } from "../actions";

export function CategoryForm({ category }: { category: AdminCategory }) {
  const [state, action] = useActionState<FormState, FormData>(saveCategory, {});
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="slug" value={category.slug} />
      <Field label="Name" htmlFor="c-name">
        <Input id="c-name" name="name" required maxLength={80} defaultValue={category.name} />
      </Field>
      <Field label="Introduction" htmlFor="c-intro" hint="One sentence at the top of the category page.">
        <textarea id="c-intro" name="intro" rows={3} maxLength={400} defaultValue={category.intro} className={`${inputClass} resize-y`} />
      </Field>
      <Field label="What a booking includes" htmlFor="c-includes" hint="One item per line.">
        <textarea id="c-includes" name="includes" rows={4} defaultValue={category.includes.join("\n")} className={`${inputClass} resize-y`} />
      </Field>
      <Field label="Starting price (₦)" htmlFor="c-price" optional hint="Leave empty to keep it hidden.">
        <Input id="c-price" name="price" inputMode="numeric" defaultValue={category.priceFromNaira ?? ""} placeholder="150000" className="num" />
      </Field>
      <FormMessage state={state} />
      <SubmitButton className="justify-self-start px-6">Save</SubmitButton>
    </form>
  );
}
