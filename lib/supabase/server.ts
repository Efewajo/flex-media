import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./env";

/**
 * Server-only Supabase client with the secret key. It can read and write every
 * table and bucket, so it must never reach the browser ("server-only" above
 * makes the build fail if a client component imports it).
 *
 * Every table has row-level security on with no policies, so this is the only
 * way in. Admin code checks the signed-in admin before using it (lib/admin/auth.ts).
 */
let client: SupabaseClient | undefined;

export function db(): SupabaseClient {
  if (client) return client;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("SUPABASE_SECRET_KEY is missing. Add it to .env.local.");
  client = createClient(supabaseUrl(), key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}

/**
 * Throws with a readable message when a Supabase call fails. A successful list
 * query always has data; a .maybeSingle() lookup can still be null, so callers
 * of those cast the result to `Row | null`.
 */
export function must<T>(result: { data: T; error: { message: string } | null }, what: string): NonNullable<T> {
  if (result.error) throw new Error(`${what}: ${result.error.message}`);
  return result.data as NonNullable<T>;
}
