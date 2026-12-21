import "server-only";
import type { CategorySlug, Photo } from "@/lib/types";
import { db, must } from "@/lib/supabase/server";
import { PHOTO_COLUMNS, publicPhoto, type PhotoRow } from "@/lib/photos";

/** Portfolio reads and writes for the dashboard. Callers check requireAdmin() first. */

export type AdminCategory = {
  slug: CategorySlug;
  name: string;
  intro: string;
  includes: string[];
  priceFromNaira: number | null;
  coverPhotoId: string | null;
  hoverPhotoId: string | null;
  photoCount: number;
};

type Row = {
  slug: CategorySlug;
  name: string;
  intro: string;
  includes: string[];
  price_from_naira: number | null;
  cover_photo_id: string | null;
  hover_photo_id: string | null;
  portfolio_photos: { count: number }[];
};

const COLUMNS = "slug, name, intro, includes, price_from_naira, cover_photo_id, hover_photo_id, portfolio_photos(count)";

function toCategory(row: Row): AdminCategory {
  return {
    slug: row.slug,
    name: row.name,
    intro: row.intro,
    includes: row.includes ?? [],
    priceFromNaira: row.price_from_naira,
    coverPhotoId: row.cover_photo_id,
    hoverPhotoId: row.hover_photo_id,
    photoCount: row.portfolio_photos?.[0]?.count ?? 0,
  };
}

export async function listCategoriesAdmin(): Promise<AdminCategory[]> {
  const rows = must(await db().from("categories").select(COLUMNS).order("sort"), "Loading categories");
  return (rows as unknown as Row[]).map(toCategory);
}

export async function findCategory(slug: string): Promise<AdminCategory | null> {
  const row = must(await db().from("categories").select(COLUMNS).eq("slug", slug).maybeSingle(), "Loading category");
  return row ? toCategory(row as unknown as Row) : null;
}

export type SortedPhoto = Photo & { sort: number };

export async function categoryPhotos(slug: string): Promise<SortedPhoto[]> {
  const rows = must(
    await db().from("portfolio_photos").select(`sort, photo:photos!inner(${PHOTO_COLUMNS})`).eq("category_slug", slug).order("sort").range(0, 4999),
    "Loading photos",
  ) as unknown as { sort: number; photo: PhotoRow }[];
  return rows.map((r) => ({ ...publicPhoto(r.photo), sort: r.sort }));
}

export async function updateCategory(slug: string, values: Record<string, unknown>) {
  must(await db().from("categories").update(values).eq("slug", slug), "Saving category");
}

export async function categoryHasPhoto(slug: string, photoId: string) {
  const row = await db().from("portfolio_photos").select("photo_id").eq("category_slug", slug).eq("photo_id", photoId).maybeSingle();
  return !!row.data;
}

export async function updatePhotoAlt(photoId: string, alt: string) {
  must(await db().from("photos").update({ alt }).eq("id", photoId), "Saving description");
}

/** Swaps a photo with its neighbour, to move it one place earlier or later. */
export async function movePhoto(slug: string, photoId: string, direction: -1 | 1) {
  const photos = must(
    await db().from("portfolio_photos").select("photo_id, sort").eq("category_slug", slug).order("sort").range(0, 4999),
    "Loading order",
  ) as { photo_id: string; sort: number }[];
  const i = photos.findIndex((p) => p.photo_id === photoId);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= photos.length) return;

  // Renumber everything 1..n with the two swapped, so equal sort values can't stall a move.
  [photos[i], photos[j]] = [photos[j], photos[i]];
  const changed = photos.map((p, n) => ({ ...p, next: n + 1 })).filter((p) => p.sort !== p.next);
  await Promise.all(
    changed.map((p) => db().from("portfolio_photos").update({ sort: p.next }).eq("photo_id", p.photo_id).eq("category_slug", slug)),
  );
}
