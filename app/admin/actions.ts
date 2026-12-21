"use server";

import { redirect } from "next/navigation";
import { authClient } from "@/lib/supabase/auth-client";
import { isAdminEmail } from "@/lib/admin/auth";

export type SignInState = { error?: string; email?: string };

export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password.", email };

  const wrong = { error: "That email and password don't match. Check them and try again.", email };
  // Only the one admin account may sign in. Don't reveal which part was wrong.
  if (!isAdminEmail(email)) {
    await new Promise((r) => setTimeout(r, 500));
    return wrong;
  }

  const supabase = await authClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.status === 429) return { error: "Too many tries. Wait a few minutes and try again.", email };
    return wrong;
  }
  redirect("/admin");
}

export async function signOut() {
  const supabase = await authClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
