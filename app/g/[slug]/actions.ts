"use server";

import { after } from "next/server";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getGalleryPreview, recordPinFailure, saveGalleryReview, tooManyPinFailures, verifyGalleryPin } from "@/lib/data";
import { grantGalleryAccess, hasGalleryAccess } from "@/lib/gallery-access";
import { sendReviewAlert } from "@/lib/notify";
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

export type ReviewState = { error?: string; done?: boolean };

/**
 * The review a client must leave before downloading. Only someone who has
 * unlocked the gallery with its PIN can send one. It's saved hidden; the admin
 * decides whether it goes on the site.
 */
export async function sendGalleryReview(_prev: ReviewState, formData: FormData): Promise<ReviewState> {
  const slug = String(formData.get("slug") ?? "");
  const clientName = String(formData.get("clientName") ?? "").trim().replace(/\s+/g, " ").slice(0, 120);
  const quote = String(formData.get("quote") ?? "").trim().slice(0, 1200);
  const rating = Number(formData.get("rating"));
  const shareOk = formData.get("shareOk") === "on";

  if (!SLUG.test(slug) || !(await hasGalleryAccess(slug))) {
    return { error: "Your gallery session has ended. Reload the page and enter your PIN again." };
  }
  if (!(Number.isInteger(rating) && rating >= 1 && rating <= 5)) return { error: "Choose a star rating from 1 to 5." };
  if (quote.length < 10) return { error: "Please write a few words about your experience (at least 10 characters)." };
  if (!clientName) return { error: "Add your name." };

  const saved = await saveGalleryReview(slug, { clientName, rating, quote, shareOk });
  if (!saved) return { error: "This gallery is no longer open. Message us on WhatsApp for help." };

  if (saved.isNew) {
    const origin =
      process.env.SITE_URL?.replace(/\/$/, "") ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : `http://${(await headers()).get("host") ?? "localhost:3000"}`);
    after(() => sendReviewAlert({ clientName, rating, quote, shareOk, eventName: saved.eventName }, origin));
  }
  refresh(); // reload the gallery with its download links
  return { done: true };
}
