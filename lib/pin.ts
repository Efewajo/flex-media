import "server-only";
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

/**
 * Gallery PINs are stored only as a salted scrypt hash ("scrypt$salt$hash").
 * The PIN itself is never saved, so nobody can read it back, not even the admin.
 */
const scrypt = promisify(scryptCallback) as (pin: string, salt: string, keylen: number) => Promise<Buffer>;

export const PIN_PATTERN = /^\d{4,8}$/;

export async function hashPin(pin: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = await scrypt(pin, salt, 32);
  return `scrypt$${salt}$${hash.toString("hex")}`;
}

// Used when the gallery doesn't exist, so a wrong slug takes as long as a wrong PIN.
const DUMMY = "scrypt$00000000000000000000000000000000$" + "0".repeat(64);

export async function checkPin(pin: string, stored: string | null | undefined) {
  const value = stored ?? DUMMY;
  const [scheme, salt, expectedHex] = value.split("$");
  if (scheme !== "scrypt" || !salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const derived = await scrypt(pin, salt, expected.length);
  return timingSafeEqual(derived, expected) && value !== DUMMY;
}
