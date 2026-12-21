"use server";

import { getCategories, saveBookingRequest } from "@/lib/data";

export type BookingResult = { ok: true } | { ok: false; error: string };

function text(value: FormDataEntryValue | null, max: number) {
  const s = typeof value === "string" ? value.trim() : "";
  return s.slice(0, max);
}

/** Saves a booking request so it shows up in the admin dashboard (/admin/bookings). */
export async function requestBooking(formData: FormData): Promise<BookingResult> {
  // Bots fill every field, including this hidden one. Pretend it worked.
  if (text(formData.get("company"), 200)) return { ok: true };

  const name = text(formData.get("name"), 120);
  const whatsapp = text(formData.get("whatsapp"), 40);
  const email = text(formData.get("email"), 200);
  const serviceSlug = text(formData.get("service"), 80);
  const date = text(formData.get("date"), 10);
  const location = text(formData.get("location"), 200);
  const notes = text(formData.get("notes"), 2000);

  const categories = await getCategories();
  const service = categories.find((c) => c.slug === serviceSlug)?.name;

  if (!name || !/^[+\d][\d\s()-]{6,}$/.test(whatsapp) || !service) {
    return { ok: false, error: "Some details are missing. Go back and check your name, WhatsApp number and type of shoot." };
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "That email address doesn't look right. Go back and fix it, or leave it empty." };
  }

  try {
    await saveBookingRequest({
      name,
      whatsapp,
      email: email || null,
      service,
      shootDate: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null,
      location: location || null,
      notes: notes || null,
    });
  } catch (error) {
    console.error(error);
    return { ok: false, error: "We couldn't send your request just now. Please try again, or message us on WhatsApp." };
  }
  return { ok: true };
}
