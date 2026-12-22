import "server-only";
import type { Photo } from "./types";
import { db, must } from "./supabase/server";
import { supabaseUrl } from "./supabase/env";

/** A row of the photos table. Keys are file paths inside a Storage bucket. */
export type PhotoRow = {
  id: string;
  bucket: "portfolio" | "galleries";
  alt: string;
  width: number;
  height: number;
  thumb_key: string;
  web_key: string;
  original_key: string;
  web_size_bytes: number;
  original_size_bytes: number;
  blur_data_url: string | null;
};

export const PHOTO_COLUMNS =
  "id, bucket, alt, width, height, thumb_key, web_key, original_key, web_size_bytes, original_size_bytes, blur_data_url";

function publicUrl(key: string) {
  const path = key.split("/").map(encodeURIComponent).join("/");
  return `${supabaseUrl()}/storage/v1/object/public/portfolio/${path}`;
}

/** Portfolio photos: public bucket, plain links. */
export function publicPhoto(row: PhotoRow): Photo {
  return {
    id: row.id,
    alt: row.alt,
    width: row.width,
    height: row.height,
    thumbUrl: publicUrl(row.thumb_key),
    webUrl: publicUrl(row.web_key),
    originalUrl: publicUrl(row.original_key),
    webSizeBytes: Number(row.web_size_bytes),
    originalSizeBytes: Number(row.original_size_bytes),
    blurDataURL: row.blur_data_url ?? undefined,
  };
}

/** How long signed gallery links work. Reloading the page makes fresh ones. */
export const SIGNED_URL_SECONDS = 60 * 60 * 3;

/**
 * Client gallery photos: private bucket, so every link is signed and stops
 * working after a few hours. Web-size and original links download with the
 * file's own name when saved.
 *
 * `downloads: false` (a gallery still waiting for its review) signs the
 * web-size copy for viewing only and leaves out the original altogether.
 */
export async function signedPhotos(
  rows: PhotoRow[],
  { thumbsOnly = false, downloads = true } = {},
): Promise<Photo[]> {
  if (rows.length === 0) return [];
  const bucket = db().storage.from("galleries");

  const thumbs = must(await bucket.createSignedUrls(rows.map((r) => r.thumb_key), SIGNED_URL_SECONDS), "Signing thumbnails");
  const files = thumbsOnly
    ? []
    : downloads
      ? must(
          await bucket.createSignedUrls(
            rows.flatMap((r) => [r.web_key, r.original_key]),
            SIGNED_URL_SECONDS,
            { download: true },
          ),
          "Signing photos",
        )
      : must(await bucket.createSignedUrls(rows.map((r) => r.web_key), SIGNED_URL_SECONDS), "Signing photos").flatMap((f) => [f, null]);

  return rows.map((row, i) => {
    const thumbUrl = thumbs[i]?.signedUrl ?? "";
    return {
      id: row.id,
      alt: row.alt,
      width: row.width,
      height: row.height,
      thumbUrl,
      webUrl: thumbsOnly ? thumbUrl : (files[i * 2]?.signedUrl ?? ""),
      originalUrl: thumbsOnly ? "" : (files[i * 2 + 1]?.signedUrl ?? ""),
      webSizeBytes: Number(row.web_size_bytes),
      originalSizeBytes: Number(row.original_size_bytes),
      blurDataURL: row.blur_data_url ?? undefined,
    };
  });
}
