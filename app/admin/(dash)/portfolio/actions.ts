"use server";

import { requireAdmin } from "@/lib/admin/auth";
import { categoryHasPhoto, findCategory, movePhoto, updateCategory, updatePhotoAlt } from "@/lib/admin/portfolio";
import { deletePhotos } from "@/lib/admin/storage";
import { refreshPortfolio } from "@/lib/admin/refresh";

export type FormState = { error?: string; message?: string };

async function categoryFrom(formData: FormData) {
  await requireAdmin();
  const category = await findCategory(String(formData.get("slug") ?? ""));
  if (!category) throw new Error("Category not found.");
  return category;
}

async function photoFrom(formData: FormData) {
  const category = await categoryFrom(formData);
  const photoId = String(formData.get("photoId") ?? "");
  if (!(await categoryHasPhoto(category.slug, photoId))) throw new Error("Photo not found.");
  return { category, photoId };
}

export async function saveCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  const category = await categoryFrom(formData);
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const intro = String(formData.get("intro") ?? "").trim().slice(0, 400);
  const includes = String(formData.get("includes") ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 12);
  const priceText = String(formData.get("price") ?? "").replace(/[₦,\s]/g, "");
  const price = priceText === "" ? null : Number(priceText);

  if (!name) return { error: "The category needs a name." };
  if (price !== null && !(Number.isInteger(price) && price >= 0 && price < 1_000_000_000)) {
    return { error: "Enter the price in naira as a whole number, like 150000, or leave it empty." };
  }
  await updateCategory(category.slug, { name, intro, includes, price_from_naira: price });
  refreshPortfolio();
  return { message: "Saved. The site shows it now." };
}

export async function setCategoryPhoto(formData: FormData) {
  const { category, photoId } = await photoFrom(formData);
  const role = formData.get("role") === "hover" ? "hover_photo_id" : "cover_photo_id";
  await updateCategory(category.slug, { [role]: photoId });
  refreshPortfolio();
}

export async function movePortfolioPhoto(formData: FormData) {
  const { category, photoId } = await photoFrom(formData);
  await movePhoto(category.slug, photoId, formData.get("direction") === "up" ? -1 : 1);
  refreshPortfolio();
}

export async function savePhotoAlt(_prev: FormState, formData: FormData): Promise<FormState> {
  const { photoId } = await photoFrom(formData);
  const alt = String(formData.get("alt") ?? "").trim().slice(0, 300);
  if (!alt) return { error: "Describe the photo in a few words." };
  await updatePhotoAlt(photoId, alt);
  refreshPortfolio();
  return { message: "Saved." };
}

export async function deletePortfolioPhoto(formData: FormData) {
  const { photoId } = await photoFrom(formData);
  await deletePhotos([photoId]);
  refreshPortfolio();
}
