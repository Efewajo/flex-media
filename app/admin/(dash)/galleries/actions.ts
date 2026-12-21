"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { createGallery, findGallery, galleryHasPhoto, removeGallery, updateGallery, endOfDayLagos } from "@/lib/admin/galleries";
import { deletePhotos } from "@/lib/admin/storage";
import { refreshAdmin } from "@/lib/admin/refresh";
import { hashPin, PIN_PATTERN } from "@/lib/pin";

export type FormState = { error?: string; message?: string; pin?: string };

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function field(formData: FormData, name: string, max = 200) {
  return String(formData.get(name) ?? "").trim().slice(0, max);
}

function readDetails(formData: FormData) {
  const fields = {
    clientName: field(formData, "clientName", 120),
    eventName: field(formData, "eventName", 120),
    eventDate: field(formData, "eventDate", 10),
    expiresOn: field(formData, "expiresOn", 10),
  };
  if (!fields.clientName || !fields.eventName) return { error: "Add the client's name and the event name." } as const;
  if (!DATE.test(fields.eventDate)) return { error: "Choose the event date." } as const;
  if (!DATE.test(fields.expiresOn)) return { error: "Choose the date the gallery closes." } as const;
  if (fields.expiresOn < fields.eventDate) return { error: "The closing date must be after the event date." } as const;
  return { fields } as const;
}

export async function createGalleryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const details = readDetails(formData);
  if ("error" in details) return { error: details.error };
  const pin = field(formData, "pin", 8);
  if (!PIN_PATTERN.test(pin)) return { error: "The PIN must be 4 to 8 digits." };

  let id: string;
  try {
    id = await createGallery(details.fields, await hashPin(pin));
  } catch (error) {
    console.error(error);
    return { error: "Couldn't create the gallery. Try again." };
  }
  redirect(`/admin/galleries/${id}`);
}

async function galleryFrom(formData: FormData) {
  await requireAdmin();
  const gallery = await findGallery(String(formData.get("id") ?? ""));
  if (!gallery) throw new Error("Gallery not found.");
  return gallery;
}

export async function saveGalleryDetails(_prev: FormState, formData: FormData): Promise<FormState> {
  const gallery = await galleryFrom(formData);
  const details = readDetails(formData);
  if ("error" in details) return { error: details.error };
  await updateGallery(gallery.id, {
    client_name: details.fields.clientName,
    event_name: details.fields.eventName,
    event_date: details.fields.eventDate,
    expires_at: endOfDayLagos(details.fields.expiresOn),
  });
  refreshAdmin();
  return { message: "Saved." };
}

export async function setGalleryPin(_prev: FormState, formData: FormData): Promise<FormState> {
  const gallery = await galleryFrom(formData);
  const pin = field(formData, "pin", 8);
  if (!PIN_PATTERN.test(pin)) return { error: "The PIN must be 4 to 8 digits." };
  await updateGallery(gallery.id, { pin_hash: await hashPin(pin) });
  return { message: "New PIN saved. The old one no longer works.", pin };
}

export async function setGalleryPublished(formData: FormData) {
  const gallery = await galleryFrom(formData);
  const publish = formData.get("publish") === "1";
  if (publish && gallery.photoCount === 0) return;
  await updateGallery(gallery.id, { published: publish });
  refreshAdmin();
}

export async function setGalleryCover(formData: FormData) {
  const gallery = await galleryFrom(formData);
  const photoId = String(formData.get("photoId") ?? "");
  if (!(await galleryHasPhoto(gallery.id, photoId))) return;
  await updateGallery(gallery.id, { cover_photo_id: photoId });
  refreshAdmin();
}

export async function deleteGalleryPhoto(formData: FormData) {
  const gallery = await galleryFrom(formData);
  const photoId = String(formData.get("photoId") ?? "");
  if (!(await galleryHasPhoto(gallery.id, photoId))) return;
  await deletePhotos([photoId]);
  // A gallery with no photos can't stay live.
  if (gallery.photoCount <= 1) await updateGallery(gallery.id, { published: false });
  refreshAdmin();
}

export async function deleteGalleryAction(formData: FormData) {
  const gallery = await galleryFrom(formData);
  await removeGallery(gallery.id);
  redirect("/admin/galleries");
}
