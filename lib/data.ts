import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Category, CategorySlug, Gallery, GalleryPreview, Photo, Review } from "./types";
import { db, must } from "./supabase/server";
import { PHOTO_COLUMNS, publicPhoto, signedPhotos, type PhotoRow } from "./photos";
import { checkPin } from "./pin";
import { categories as mockCategories, portfolio as mockPortfolio } from "./mock/portfolio";
import { reviews as placeholderReviews } from "./mock/reviews";

/**
 * The only way pages get data. Rows come from Supabase, photo files from
 * Supabase Storage. The admin dashboard (/admin) is where all of it is edited.
 *
 * Until a category has real photos, it keeps showing the sample photos, and
 * until a review is published, the placeholder reviews show.
 */

/** Cache tags. Admin actions refresh these after a change (lib/admin/refresh.ts). */
export const TAGS = { portfolio: "portfolio", reviews: "reviews" } as const;

// ---- Public portfolio -------------------------------------------------------

type CategoryRow = {
  slug: CategorySlug;
  name: string;
  intro: string;
  includes: string[];
  price_from_naira: number | null;
  cover: PhotoRow | null;
  hover: PhotoRow | null;
};

/** The first two photos of each category, used when no cover or hover photo is chosen. */
async function firstPhotos(): Promise<Map<string, PhotoRow[]>> {
  const rows = must(
    await db()
      .from("portfolio_photos")
      .select(`category_slug, sort, photo:photos!inner(${PHOTO_COLUMNS})`)
      .order("sort"),
    "Loading portfolio photos",
  ) as unknown as { category_slug: string; photo: PhotoRow }[];
  const map = new Map<string, PhotoRow[]>();
  for (const row of rows) {
    const list = map.get(row.category_slug) ?? [];
    if (list.length < 2) list.push(row.photo);
    map.set(row.category_slug, list);
  }
  return map;
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheTag(TAGS.portfolio);
  cacheLife("days");

  const [rows, firsts] = await Promise.all([
    db()
      .from("categories")
      .select(
        `slug, name, intro, includes, price_from_naira,
         cover:photos!categories_cover_photo_id_fkey(${PHOTO_COLUMNS}),
         hover:photos!categories_hover_photo_id_fkey(${PHOTO_COLUMNS})`,
      )
      .order("sort")
      .then((r) => must(r, "Loading categories") as unknown as CategoryRow[]),
    firstPhotos(),
  ]);

  return rows.map((row) => {
    const sample = mockCategories.find((c) => c.slug === row.slug);
    const [first, second] = firsts.get(row.slug) ?? [];
    const cover = row.cover ?? first;
    const hover = row.hover ?? second ?? cover;
    return {
      slug: row.slug,
      name: row.name,
      intro: row.intro,
      coverPhoto: cover ? publicPhoto(cover) : sample!.coverPhoto,
      hoverPhoto: hover ? publicPhoto(hover) : sample!.hoverPhoto,
      service: { includes: row.includes, priceFromNaira: row.price_from_naira },
    };
  });
}

export async function getCategory(slug: string): Promise<Category | null> {
  "use cache";
  cacheTag(TAGS.portfolio);
  cacheLife("days");
  return (await getCategories()).find((c) => c.slug === slug) ?? null;
}

/**
 * Photos for one category, in display order. Pass `limit`/`offset` to page
 * through them.
 */
export async function getPortfolioPhotos(
  category: CategorySlug,
  { offset = 0, limit }: { offset?: number; limit?: number } = {},
): Promise<Photo[]> {
  "use cache";
  cacheTag(TAGS.portfolio);
  cacheLife("days");

  let query = db()
    .from("portfolio_photos")
    .select(`sort, photo:photos!inner(${PHOTO_COLUMNS})`, { count: "exact" })
    .eq("category_slug", category)
    .order("sort");
  query = limit === undefined ? query.range(offset, offset + 9999) : query.range(offset, offset + limit - 1);

  const { data, count, error } = await query;
  if (error) throw new Error(`Loading photos: ${error.message}`);

  if (!count) {
    const sample = mockPortfolio[category] ?? [];
    return limit === undefined ? sample.slice(offset) : sample.slice(offset, offset + limit);
  }
  return (data as unknown as { photo: PhotoRow }[]).map((r) => publicPhoto(r.photo));
}

/** Published client reviews. Placeholders until the first real one is published. */
export async function getReviews(): Promise<Review[]> {
  "use cache";
  cacheTag(TAGS.reviews);
  cacheLife("days");

  const rows = must(
    await db()
      .from("reviews")
      .select("id, client_name, rating, quote, tags, project_count, client_since")
      .eq("published", true)
      .order("sort")
      .order("created_at", { ascending: false }),
    "Loading reviews",
  );
  if (rows.length === 0) return placeholderReviews;

  return rows.map((r) => ({
    id: r.id,
    clientName: r.client_name,
    rating: r.rating,
    quote: r.quote,
    tags: r.tags ?? [],
    projectCount: r.project_count,
    clientSince: r.client_since ? String(r.client_since).slice(0, 7) : null,
  }));
}

// ---- Private client galleries (server only, never cached) ------------------

type GalleryRow = {
  id: string;
  slug: string;
  client_name: string;
  event_name: string;
  event_date: string;
  expires_at: string;
  cover_photo_id: string | null;
  zip_key: string | null;
  zip_size_bytes: number | null;
  web_zip_key: string | null;
  web_zip_size_bytes: number | null;
  review_given_at: string | null;
};

const GALLERY_COLUMNS =
  "id, slug, client_name, event_name, event_date, expires_at, cover_photo_id, zip_key, zip_size_bytes, web_zip_key, web_zip_size_bytes, review_given_at";

async function findPublishedGallery(slug: string): Promise<GalleryRow | null> {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  return must(
    await db().from("galleries").select(GALLERY_COLUMNS).eq("slug", slug).eq("published", true).maybeSingle(),
    "Loading gallery",
  ) as GalleryRow | null;
}

async function galleryPhotoRows(galleryId: string): Promise<PhotoRow[]> {
  const rows = must(
    await db()
      .from("gallery_photos")
      .select(`sort, photo:photos!inner(${PHOTO_COLUMNS})`)
      .eq("gallery_id", galleryId)
      .order("sort")
      .range(0, 4999),
    "Loading gallery photos",
  ) as unknown as { photo: PhotoRow }[];
  return rows.map((r) => r.photo);
}

async function coverRow(gallery: GalleryRow): Promise<PhotoRow | null> {
  if (gallery.cover_photo_id) {
    const row = must(
      await db().from("photos").select(PHOTO_COLUMNS).eq("id", gallery.cover_photo_id).maybeSingle(),
      "Loading cover",
    ) as PhotoRow | null;
    if (row) return row;
  }
  const first = must(
    await db()
      .from("gallery_photos")
      .select(`photo:photos!inner(${PHOTO_COLUMNS})`)
      .eq("gallery_id", gallery.id)
      .order("sort")
      .limit(1),
    "Loading cover",
  ) as unknown as { photo: PhotoRow }[];
  return first[0]?.photo ?? null;
}

/**
 * What the locked screen may show: the cover, event name and date, and when
 * the gallery closes. Only published galleries with at least one photo.
 */
export async function getGalleryPreview(slug: string): Promise<(GalleryPreview & { expiresAt: string }) | null> {
  const gallery = await findPublishedGallery(slug);
  if (!gallery) return null;
  const cover = await coverRow(gallery);
  if (!cover) return null;
  const [coverPhoto] = await signedPhotos([cover]);
  return {
    slug: gallery.slug,
    eventName: gallery.event_name,
    eventDate: gallery.event_date,
    expiresAt: gallery.expires_at,
    // The locked screen never gets the full-size original.
    coverPhoto: { ...coverPhoto, originalUrl: "" },
  };
}

/** The whole gallery with signed photo links. Only call after the PIN cookie checks out. */
export async function getGalleryBySlug(slug: string): Promise<Gallery | null> {
  const gallery = await findPublishedGallery(slug);
  if (!gallery) return null;

  const rows = await galleryPhotoRows(gallery.id);
  if (rows.length === 0) return null;
  const reviewed = gallery.review_given_at !== null;
  // No download links leave the server until the client has left a review.
  const photos = await signedPhotos(rows, { downloads: reviewed });
  const cover = photos.find((p) => p.id === gallery.cover_photo_id) ?? photos[0];

  const sum = (pick: (p: Photo) => number) => photos.reduce((total, p) => total + pick(p), 0);

  return {
    id: gallery.id,
    slug: gallery.slug,
    clientName: gallery.client_name,
    eventName: gallery.event_name,
    eventDate: gallery.event_date,
    coverPhoto: cover,
    photos,
    expiresAt: gallery.expires_at,
    reviewed,
    // "Download all" zips aren't built yet; until then these stay empty.
    zipUrl: "",
    zipSizeBytes: gallery.zip_size_bytes ?? sum((p) => p.originalSizeBytes),
    webZipUrl: "",
    webZipSizeBytes: gallery.web_zip_size_bytes ?? sum((p) => p.webSizeBytes),
  };
}

export async function verifyGalleryPin(slug: string, pin: string): Promise<boolean> {
  const row = /^[a-z0-9-]{1,80}$/.test(slug)
    ? (must(
        await db().from("galleries").select("pin_hash").eq("slug", slug).eq("published", true).maybeSingle(),
        "Checking PIN",
      ) as { pin_hash: string } | null)
    : null;
  return checkPin(pin, row?.pin_hash);
}

// ---- Gallery reviews ----------------------------------------------------------

export type GalleryReviewInput = { clientName: string; rating: number; quote: string; shareOk: boolean };

/**
 * Saves a client's review as hidden (the admin chooses whether to show it) and
 * unlocks the gallery's downloads. Returns the gallery's event name, or null if
 * the gallery isn't open. A second review for the same gallery is ignored.
 */
export async function saveGalleryReview(slug: string, input: GalleryReviewInput): Promise<{ eventName: string; isNew: boolean } | null> {
  const gallery = await findPublishedGallery(slug);
  if (!gallery || new Date(gallery.expires_at).getTime() <= Date.now()) return null;
  if (gallery.review_given_at) return { eventName: gallery.event_name, isNew: false };

  must(
    await db().from("reviews").insert({
      client_name: input.clientName,
      rating: input.rating,
      quote: input.quote,
      share_ok: input.shareOk,
      gallery_id: gallery.id,
      published: false,
    }),
    "Saving review",
  );
  must(
    await db().from("galleries").update({ review_given_at: new Date().toISOString() }).eq("id", gallery.id).is("review_given_at", null),
    "Unlocking downloads",
  );
  return { eventName: gallery.event_name, isNew: true };
}

// ---- Wrong-PIN limit --------------------------------------------------------

const PIN_WINDOW_MINUTES = 15;
const PIN_MAX_FAILURES = 10;

/** True after about 10 wrong PINs for this gallery from this connection in 15 minutes. */
export async function tooManyPinFailures(slug: string, ip: string): Promise<boolean> {
  const since = new Date(Date.now() - PIN_WINDOW_MINUTES * 60_000).toISOString();
  const { count, error } = await db()
    .from("pin_attempts")
    .select("id", { count: "exact", head: true })
    .eq("gallery_slug", slug)
    .eq("ip", ip)
    .gte("created_at", since);
  if (error) throw new Error(`Checking PIN attempts: ${error.message}`);
  return (count ?? 0) >= PIN_MAX_FAILURES;
}

export async function recordPinFailure(slug: string, ip: string) {
  await db().from("pin_attempts").insert({ gallery_slug: slug, ip });
  // Old attempts are no longer needed; keep the table small.
  const dayAgo = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
  await db().from("pin_attempts").delete().lt("created_at", dayAgo);
}

// ---- Booking requests -------------------------------------------------------

export type BookingInput = {
  name: string;
  whatsapp: string;
  email: string | null;
  service: string;
  shootDate: string | null;
  location: string | null;
  notes: string | null;
};

export async function saveBookingRequest(input: BookingInput) {
  must(
    await db().from("booking_requests").insert({
      name: input.name,
      whatsapp: input.whatsapp,
      email: input.email,
      service: input.service,
      shoot_date: input.shootDate,
      location: input.location,
      notes: input.notes,
    }),
    "Saving booking request",
  );
}
