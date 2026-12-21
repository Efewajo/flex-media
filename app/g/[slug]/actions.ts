"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getGalleryPreview, recordPinFailure, tooManyPinFailures, verifyGalleryPin } from "@/lib/data";
import { grantGalleryAccess } from "@/lib/gallery-access";
import { PIN_PATTERN } from "@/lib/pin";

export type UnlockState = { error?: string };

const SLUG = /^[a-z0-9-]{1,80}$/;

async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim().slice(0, 64);
}

/**
 * Checks a gallery PIN on the server. The PIN and its hash never reach the browser.
 * After about 10 wrong PINs in 15 minutes from one connection, it pauses.
 */
export async function unlockGallery(_prev: UnlockState, formData: FormData): Promise<UnlockState> {
  const slug = String(formData.get("slug") ?? "");
  const pin = String(formData.get("pin") ?? "").replace(/\s/g, "");

  if (!SLUG.test(slug)) return { error: "This gallery link doesn't look right. Check the link we sent you." };
  if (!PIN_PATTERN.test(pin)) return { error: "Enter the PIN as digits only, for example 1234." };

  const ip = await clientIp();
  if (await tooManyPinFailures(slug, ip)) {
    return { error: "Too many tries. Please wait 15 minutes, or message us on WhatsApp for help." };
  }

  const gallery = await getGalleryPreview(slug);
  const ok = gallery ? await verifyGalleryPin(slug, pin) : false;

  if (!gallery || !ok) {
    await recordPinFailure(slug, ip);
    await new Promise((r) => setTimeout(r, 400)); // slow down guessing
    return { error: "That PIN didn't match. Check the message we sent with your link and try again." };
  }

  await grantGalleryAccess(slug, gallery.expiresAt);
  redirect(`/g/${slug}`);
}
