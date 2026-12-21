"use server";

import { requireAdmin } from "@/lib/admin/auth";
import { deleteReview, saveReview } from "@/lib/admin/records";
import { refreshReviews } from "@/lib/admin/refresh";

export type FormState = { error?: string; message?: string; saved?: number };

const UUID = /^[0-9a-f-]{36}$/;

export async function saveReviewAction(prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const idText = String(formData.get("id") ?? "");
  const id = UUID.test(idText) ? idText : null;

  const clientName = String(formData.get("clientName") ?? "").trim().slice(0, 120);
  const quote = String(formData.get("quote") ?? "").trim().slice(0, 1200);
  const rating = Number(formData.get("rating"));
  const tags = String(formData.get("tags") ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 6);
  const projectsText = String(formData.get("projectCount") ?? "").trim();
  const projectCount = projectsText === "" ? null : Number(projectsText);
  const since = String(formData.get("clientSince") ?? "").trim();
  const published = formData.get("published") === "on";
  const sort = Number(formData.get("sort") ?? 0) || 0;

  if (!clientName || !quote) return { error: "Add the client's name and what they said." };
  if (!(Number.isInteger(rating) && rating >= 1 && rating <= 5)) return { error: "Choose a rating from 1 to 5." };
  if (projectCount !== null && !(Number.isInteger(projectCount) && projectCount >= 0 && projectCount < 1000)) {
    return { error: "Projects must be a whole number, or leave it empty." };
  }
  if (since && !/^\d{4}-\d{2}$/.test(since)) return { error: "Choose the month they became a client, or leave it empty." };

  await saveReview(id, {
    client_name: clientName,
    quote,
    rating,
    tags,
    project_count: projectCount,
    client_since: since ? `${since}-01` : null,
    published,
    sort,
  });
  refreshReviews();
  return { message: published ? "Saved. It's on the site now." : "Saved as hidden.", saved: (prev.saved ?? 0) + 1 };
}

export async function togglePublishedReview(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) return;
  await saveReview(id, { published: formData.get("publish") === "1" });
  refreshReviews();
}

export async function deleteReviewAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) return;
  await deleteReview(id);
  refreshReviews();
}
