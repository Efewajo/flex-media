import "server-only";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { createServerClient } from "@supabase/ssr";
import { supabasePublishableKey, supabaseUrl } from "./env";

/**
 * Supabase Auth client tied to this request's cookies. Used only to sign the
 * admin in and out and to check who is signed in. It uses the publishable key,
 * which can read no data on its own.
 */
export async function authClient() {
  const store = await cookies();
  // The auth library reads the clock to check token expiry: request-time work only.
  await io();
  return createServerClient(supabaseUrl(), supabasePublishableKey(), {
    cookies: {
      getAll: () => store.getAll(),
      setAll(toSet) {
        try {
          for (const { name, value, options } of toSet) store.set(name, value, options);
        } catch {
          // Pages can't set cookies; proxy.ts refreshes the session instead.
        }
      },
    },
  });
}
