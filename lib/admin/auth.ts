import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { authClient } from "@/lib/supabase/auth-client";

export type Admin = { email: string };

function adminEmail() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!email) throw new Error("ADMIN_EMAIL is missing. Add it to .env.local.");
  return email;
}

export function isAdminEmail(email: string | undefined | null) {
  return !!email && email.trim().toLowerCase() === adminEmail();
}

/**
 * The signed-in admin, or null. Verifies the session token's signature
 * (getClaims), then checks the email against ADMIN_EMAIL. Once per request.
 */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  const supabase = await authClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data) return null;
  const email = typeof data.claims.email === "string" ? data.claims.email : null;
  return isAdminEmail(email) ? { email: email! } : null;
});

/**
 * Call at the start of every admin page and every admin action. Sends anyone
 * else to the sign-in page. Hiding buttons is not enough: this is the real check.
 */
export async function requireAdmin(): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
