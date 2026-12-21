import "server-only";
import { randomBytes } from "node:crypto";
import { db, must } from "@/lib/supabase/server";
import { PHOTO_COLUMNS, signedPhotos, type PhotoRow } from "@/lib/photos";
import type { Photo } from "@/lib/types";
import { deletePhotos } from "./storage";

/** Gallery reads and writes for the dashboard. Callers check requireAdmin() first. */

export type AdminGallery = {
  id: string;
  slug: string;
  clientName: string;
  eventName: string;
  eventDate: string;
  expiresAt: string;
  published: boolean;
  coverPhotoId: string | null;
  photoCount: number;
  createdAt: string;
};

type Row = {
  id: string;
  slug: string;
  client_name: string;
  event_name: string;
  event_date: string;
  expires_at: string;
  published: boolean;
  cover_photo_id: string | null;
  created_at: string;
  gallery_photos: { count: number }[];
};

const COLUMNS = "id, slug, client_name, event_name, event_date, expires_at, published, cover_photo_id, created_at, gallery_photos(count)";

function toGallery(row: Row): AdminGallery {
  return {
    id: row.id,
    slug: row.slug,
    clientName: row.client_name,
    eventName: row.event_name,
    eventDate: row.event_date,
    expiresAt: row.expires_at,
    published: row.published,
    coverPhotoId: row.cover_photo_id,
    photoCount: row.gallery_photos?.[0]?.count ?? 0,
    createdAt: row.created_at,
  };
}

export async function listGalleries(): Promise<AdminGallery[]> {
  const rows = must(await db().from("galleries").select(COLUMNS).order("created_at", { ascending: false }), "Loading galleries");
  return (rows as unknown as Row[]).map(toGallery);
}

export async function findGallery(id: string): Promise<AdminGallery | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const row = must(await db().from("galleries").select(COLUMNS).eq("id", id).maybeSingle(), "Loading gallery");
  return row ? toGallery(row as unknown as Row) : null;
}

/** The gallery's photos with short-lived thumbnail links, for the dashboard grid. */
export async function galleryThumbs(id: string): Promise<Photo[]> {
  const rows = must(
    await db().from("gallery_photos").select(`photo:photos!inner(${PHOTO_COLUMNS})`).eq("gallery_id", id).order("sort").range(0, 4999),
    "Loading photos",
  ) as unknown as { photo: PhotoRow }[];
  return signedPhotos(rows.map((r) => r.photo), { thumbsOnly: true });
}

/** "Ada & Tunde's Wedding" -> "ada-tunde-s-wedding-k3x9q2", hard to guess. */
export function makeSlug(eventName: string) {
  const base = eventName.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "gallery";
  const suffix = randomBytes(4).toString("hex").slice(0, 6);
  return `${base}-${suffix}`;
}

export type GalleryFields = { clientName: string; eventName: string; eventDate: string; expiresOn: string };

/** Galleries close at the end of the chosen day, Lagos time. */
export function endOfDayLagos(date: string) {
  return `${date}T23:59:59+01:00`;
}

export async function createGallery(fields: GalleryFields, pinHash: string) {
  const row = must(
    await db()
      .from("galleries")
      .insert({
        slug: makeSlug(fields.eventName),
        client_name: fields.clientName,
        event_name: fields.eventName,
        event_date: fields.eventDate,
        expires_at: endOfDayLagos(fields.expiresOn),
        pin_hash: pinHash,
        published: false,
      })
      .select("id")
      .single(),
    "Creating gallery",
  ) as { id: string };
  return row.id;
}

export async function updateGallery(id: string, values: Record<string, unknown>) {
  must(await db().from("galleries").update(values).eq("id", id), "Saving gallery");
}

/** Deletes the gallery, its photo files and its rows. */
export async function removeGallery(id: string) {
  const links = must(await db().from("gallery_photos").select("photo_id").eq("gallery_id", id).range(0, 9999), "Finding photos") as { photo_id: string }[];
  await deletePhotos(links.map((l) => l.photo_id));
  must(await db().from("galleries").delete().eq("id", id), "Deleting gallery");
}

/** True if the photo belongs to the gallery. */
export async function galleryHasPhoto(galleryId: string, photoId: string) {
  const row = await db().from("gallery_photos").select("photo_id").eq("gallery_id", galleryId).eq("photo_id", photoId).maybeSingle();
  return !!row.data;
}
