import "server-only";
import { db, must } from "@/lib/supabase/server";

/** Reviews and booking requests for the dashboard. Callers check requireAdmin() first. */

export type AdminReview = {
  id: string;
  clientName: string;
  rating: number;
  quote: string;
  tags: string[];
  projectCount: number | null;
  clientSince: string | null; // "2025-03"
  published: boolean;
  sort: number;
  /** Event name of the client gallery it was sent from, or null if added by hand. */
  fromGallery: string | null;
  /** False when the client asked for it not to be shown on the site. */
  shareOk: boolean;
};

export async function listReviews(): Promise<AdminReview[]> {
  const rows = must(
    await db()
      .from("reviews")
      .select("id, client_name, rating, quote, tags, project_count, client_since, published, sort, share_ok, gallery:galleries(event_name)")
      .order("sort")
      .order("created_at", { ascending: false }),
    "Loading reviews",
  );
  return rows.map((r) => ({
    id: r.id,
    clientName: r.client_name,
    rating: r.rating,
    quote: r.quote,
    tags: r.tags ?? [],
    projectCount: r.project_count,
    clientSince: r.client_since ? String(r.client_since).slice(0, 7) : null,
    published: r.published,
    sort: r.sort,
    fromGallery: (r.gallery as unknown as { event_name: string } | null)?.event_name ?? null,
    shareOk: r.share_ok ?? true,
  }));
}

export async function saveReview(id: string | null, values: Record<string, unknown>) {
  if (id) must(await db().from("reviews").update(values).eq("id", id), "Saving review");
  else must(await db().from("reviews").insert(values), "Adding review");
}

export async function deleteReview(id: string) {
  must(await db().from("reviews").delete().eq("id", id), "Deleting review");
}

export const BOOKING_STATUSES = ["new", "contacted", "booked", "closed"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export type AdminBooking = {
  id: string;
  name: string;
  whatsapp: string;
  email: string | null;
  service: string;
  shootDate: string | null;
  location: string | null;
  notes: string | null;
  status: BookingStatus;
  createdAt: string;
};

export async function listBookings(status?: BookingStatus): Promise<AdminBooking[]> {
  let query = db()
    .from("booking_requests")
    .select("id, name, whatsapp, email, service, shoot_date, location, notes, status, created_at")
    .order("created_at", { ascending: false })
    .limit(300);
  if (status) query = query.eq("status", status);
  const rows = must(await query, "Loading bookings");
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    whatsapp: r.whatsapp,
    email: r.email,
    service: r.service,
    shootDate: r.shoot_date,
    location: r.location,
    notes: r.notes,
    status: r.status,
    createdAt: r.created_at,
  }));
}

export async function bookingCounts(): Promise<Record<BookingStatus, number>> {
  const counts = await Promise.all(
    BOOKING_STATUSES.map(async (status) => {
      const { count, error } = await db().from("booking_requests").select("id", { count: "exact", head: true }).eq("status", status);
      if (error) throw new Error(`Counting bookings: ${error.message}`);
      return [status, count ?? 0] as const;
    }),
  );
  return Object.fromEntries(counts) as Record<BookingStatus, number>;
}

export async function setBookingStatus(id: string, status: BookingStatus) {
  must(await db().from("booking_requests").update({ status }).eq("id", id), "Saving status");
}

export async function deleteBooking(id: string) {
  must(await db().from("booking_requests").delete().eq("id", id), "Deleting booking");
}

/** "0901 264 7010" -> "2349012647010", for wa.me links. */
export function whatsappNumber(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) return `234${digits.slice(1)}`;
  return digits;
}
