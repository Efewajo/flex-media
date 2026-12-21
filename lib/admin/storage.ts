import "server-only";
import { randomUUID } from "node:crypto";
import type { CategorySlug } from "@/lib/types";
import { db, must } from "@/lib/supabase/server";

/**
 * Where uploaded photos go, and the bookkeeping around them.
 * Only call from admin actions, after requireAdmin().
 *
 * File layout in Storage:
 *   portfolio/<category>/<photo id>/thumb.webp, <name>-web.webp, <name>.jpg
 *   galleries/<gallery id>/<photo id>/thumb.webp, <name>-web.webp, <name>.jpg
 */

export type UploadTarget = { kind: "gallery"; id: string } | { kind: "portfolio"; slug: CategorySlug };

const CATEGORY_SLUGS: CategorySlug[] = ["weddings-events", "portraits-fashion", "convocation-graduation", "corporate-product"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export function bucketFor(target: UploadTarget) {
  return target.kind === "gallery" ? "galleries" : "portfolio";
}

/** Checks the target is real. Throws otherwise. */
export async function checkTarget(target: UploadTarget) {
  if (target.kind === "portfolio") {
    if (!CATEGORY_SLUGS.includes(target.slug)) throw new Error("Unknown category.");
    return;
  }
  if (!UUID.test(target.id)) throw new Error("Unknown gallery.");
  const row = await db().from("galleries").select("id").eq("id", target.id).maybeSingle();
  if (!row.data) throw new Error("Unknown gallery.");
}

function folder(target: UploadTarget, photoId: string) {
  return `${target.kind === "gallery" ? target.id : target.slug}/${photoId}`;
}

/** "IMG 2041 (1).JPG" -> "img-2041-1" */
function safeName(fileName: string) {
  const base = fileName.replace(/\.[^.]*$/, "").normalize("NFKD").replace(/[^\w-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").toLowerCase();
  return base.slice(0, 60) || "photo";
}

export type SignedUpload = { path: string; token: string };
export type PreparedUpload = { photoId: string; bucket: string; thumb: SignedUpload; web: SignedUpload; original: SignedUpload };

/** One-time upload links for the three files of one photo. */
export async function prepareUpload(
  target: UploadTarget,
  file: { name: string; originalType: string; thumbType: string; webType: string },
): Promise<PreparedUpload> {
  const originalExt = EXT[file.originalType];
  const thumbExt = EXT[file.thumbType];
  const webExt = EXT[file.webType];
  if (!originalExt || !thumbExt || !webExt) throw new Error("Only JPEG, PNG and WebP photos can be uploaded.");

  const photoId = randomUUID();
  const dir = folder(target, photoId);
  const cleaned = safeName(file.name);
  const name = cleaned === "thumb" ? "thumb-photo" : cleaned; // keep clear of the thumbnail's name
  const bucket = db().storage.from(bucketFor(target));

  const sign = async (path: string): Promise<SignedUpload> => {
    const data = must(await bucket.createSignedUploadUrl(path), "Preparing upload");
    return { path: data.path, token: data.token };
  };
  const [thumb, web, original] = await Promise.all([
    sign(`${dir}/thumb.${thumbExt}`),
    sign(`${dir}/${name}-web.${webExt}`),
    sign(`${dir}/${name}.${originalExt}`),
  ]);
  return { photoId, bucket: bucketFor(target), thumb, web, original };
}

export type UploadedPhoto = {
  photoId: string;
  width: number;
  height: number;
  alt: string;
  blurDataUrl: string | null;
  /** The paths from prepareUpload, sent back after uploading. */
  paths: { thumb: string; web: string; original: string };
};

/**
 * After the browser has uploaded the files: checks they're really there, then
 * saves the photo and adds it to the end of the gallery or category.
 */
export async function registerPhoto(target: UploadTarget, photo: UploadedPhoto) {
  if (!UUID.test(photo.photoId)) throw new Error("Bad photo id.");
  const width = Math.round(photo.width);
  const height = Math.round(photo.height);
  if (!(width > 0 && height > 0 && width < 30000 && height < 30000)) throw new Error("Bad photo size.");
  const blur = photo.blurDataUrl && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(photo.blurDataUrl) && photo.blurDataUrl.length < 6000 ? photo.blurDataUrl : null;

  const bucketName = bucketFor(target);
  const dir = folder(target, photo.photoId);
  const files = must(await db().storage.from(bucketName).list(dir, { limit: 10 }), "Checking upload");

  const find = (path: string) => (path.startsWith(`${dir}/`) ? files.find((f) => `${dir}/${f.name}` === path) : undefined);
  const thumb = find(photo.paths.thumb);
  const web = find(photo.paths.web);
  const original = find(photo.paths.original);
  if (new Set([photo.paths.thumb, photo.paths.web, photo.paths.original]).size !== 3) throw new Error("Bad upload paths.");
  if (!thumb || !web || !original) throw new Error("Some files didn't finish uploading.");

  const size = (f: { metadata: Record<string, unknown> | null }) => Number((f.metadata as { size?: number } | null)?.size ?? 0);

  const inserted = await db().from("photos").insert({
      id: photo.photoId,
      bucket: bucketName,
      alt: photo.alt.trim().slice(0, 300),
      width,
      height,
      thumb_key: `${dir}/${thumb.name}`,
      web_key: `${dir}/${web.name}`,
      original_key: `${dir}/${original.name}`,
      web_size_bytes: size(web),
      original_size_bytes: size(original),
      blur_data_url: blur,
    });
  if (inserted.error) {
    // Don't leave the uploaded files behind with nothing pointing at them.
    await db().storage.from(bucketName).remove([photo.paths.thumb, photo.paths.web, photo.paths.original]);
    throw new Error(`Saving photo: ${inserted.error.message}`);
  }

  const link = target.kind === "gallery"
    ? { table: "gallery_photos", match: { gallery_id: target.id } }
    : { table: "portfolio_photos", match: { category_slug: target.slug } };

  const last = must(
    await db().from(link.table).select("sort").match(link.match).order("sort", { ascending: false }).limit(1),
    "Ordering photo",
  ) as { sort: number }[];
  const sort = (last[0]?.sort ?? 0) + 1;

  const linked = await db().from(link.table).insert({ ...link.match, photo_id: photo.photoId, sort });
  if (linked.error) {
    await deletePhotos([photo.photoId]);
    throw new Error(`Adding photo: ${linked.error.message}`);
  }
}

/** Removes photos: their files in Storage and their rows (links go with them). */
export async function deletePhotos(ids: string[]) {
  const valid = ids.filter((id) => UUID.test(id));
  if (valid.length === 0) return;
  for (let i = 0; i < valid.length; i += 200) {
    const chunk = valid.slice(i, i + 200);
    const rows = must(
      await db().from("photos").select("bucket, thumb_key, web_key, original_key").in("id", chunk),
      "Finding photos",
    ) as { bucket: string; thumb_key: string; web_key: string; original_key: string }[];

    for (const bucketName of ["portfolio", "galleries"]) {
      const keys = rows.filter((r) => r.bucket === bucketName).flatMap((r) => [r.thumb_key, r.web_key, r.original_key]);
      if (keys.length) must(await db().storage.from(bucketName).remove(keys), "Deleting files");
    }
    must(await db().from("photos").delete().in("id", chunk), "Deleting photos");
  }
}
