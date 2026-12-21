"use server";

import { requireAdmin } from "@/lib/admin/auth";
import { checkTarget, prepareUpload, registerPhoto, type PreparedUpload, type UploadTarget, type UploadedPhoto } from "@/lib/admin/storage";
import { refreshAdmin, refreshPortfolio } from "@/lib/admin/refresh";

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

function failure(error: unknown): { ok: false; error: string } {
  console.error(error);
  return { ok: false, error: error instanceof Error ? error.message : "Something went wrong." };
}

export async function startPhotoUpload(
  target: UploadTarget,
  file: { name: string; originalType: string; thumbType: string; webType: string },
): Promise<Result<PreparedUpload>> {
  await requireAdmin();
  try {
    await checkTarget(target);
    return { ok: true, value: await prepareUpload(target, file) };
  } catch (error) {
    return failure(error);
  }
}

export async function finishPhotoUpload(target: UploadTarget, photo: UploadedPhoto): Promise<Result<null>> {
  await requireAdmin();
  try {
    await checkTarget(target);
    await registerPhoto(target, photo);
    return { ok: true, value: null };
  } catch (error) {
    return failure(error);
  }
}

/** Called once after a batch, so the page and the public site show the new photos. */
export async function photoBatchDone(target: UploadTarget) {
  await requireAdmin();
  if (target.kind === "portfolio") refreshPortfolio();
  else refreshAdmin();
}
