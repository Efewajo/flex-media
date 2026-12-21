import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { io } from "next/cache";

/**
 * After a correct PIN, the browser gets a signed, httpOnly cookie for that one
 * gallery. The page checks the cookie on the server before sending any photos.
 * Set GALLERY_ACCESS_SECRET in .env.local (and in your host's settings).
 */

const MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // stay unlocked for 7 days on this device

function secret() {
  const value = process.env.GALLERY_ACCESS_SECRET;
  if (value && value.length >= 32) return value;
  if (process.env.NODE_ENV === "production") {
    throw new Error("GALLERY_ACCESS_SECRET is missing or shorter than 32 characters.");
  }
  return "dev-only-secret-change-me-dev-only-secret";
}

function cookieName(slug: string) {
  return `fm_g_${slug}`;
}

function sign(slug: string, expiresAtSeconds: number) {
  return createHmac("sha256", secret()).update(`${slug}.${expiresAtSeconds}`).digest("base64url");
}

export async function grantGalleryAccess(slug: string, galleryExpiresAt: string) {
  const now = Math.floor(Date.now() / 1000);
  const galleryEnds = Math.floor(new Date(galleryExpiresAt).getTime() / 1000);
  const expires = Math.min(now + MAX_AGE_SECONDS, galleryEnds);
  if (expires <= now) return;

  (await cookies()).set(cookieName(slug), `${expires}.${sign(slug, expires)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: `/g/${slug}`,
    maxAge: expires - now,
  });
}

export async function hasGalleryAccess(slug: string): Promise<boolean> {
  const value = (await cookies()).get(cookieName(slug))?.value;
  if (!value) return false;
  await io(); // compares against the current time below

  const [expiresText, signature] = value.split(".");
  const expires = Number(expiresText);
  if (!Number.isFinite(expires) || !signature) return false;
  if (expires <= Math.floor(Date.now() / 1000)) return false;

  const expected = Buffer.from(sign(slug, expires));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** True once a gallery's availability date has passed. */
export function isGalleryExpired(expiresAt: string, now: number = Date.now()) {
  return new Date(expiresAt).getTime() <= now;
}
