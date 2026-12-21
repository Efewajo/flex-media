"use client";

import { useActionState } from "react";
import { Field, Input } from "@/components/ui/field";
import { pillClass } from "@/components/ui/pill";
import { signIn, type SignInState } from "../actions";

export function SignInForm() {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, {});
  return (
    <form action={action} className="mt-7 grid gap-5">
      <Field label="Email" htmlFor="admin-email">
        <Input id="admin-email" name="email" type="email" autoComplete="username" required defaultValue={state.email} aria-invalid={state.error ? true : undefined} />
      </Field>
      <Field label="Password" htmlFor="admin-password">
        <Input id="admin-password" name="password" type="password" autoComplete="current-password" required aria-invalid={state.error ? true : undefined} />
      </Field>
      {state.error ? (
        <p role="alert" className="text-sm text-error">
          {state.error}
        </p>
      ) : null}
      <button type="submit" disabled={pending} aria-busy={pending} className={pillClass("grad", "min-h-12 w-full")}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <p className="text-xs text-muted">Forgot your password? It can be reset from the Supabase dashboard, under Authentication → Users.</p>
    </form>
  );
}
