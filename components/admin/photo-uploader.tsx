"use client";

import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { ImagePlus } from "lucide-react";
import type { UploadTarget } from "@/lib/admin/storage";
import { finishPhotoUpload, photoBatchDone, startPhotoUpload } from "@/app/admin/(dash)/upload-actions";
import { ACCEPT_ATTR, byFileName, isAcceptedFile, processImage, toUploadable } from "./process-image";
import { pillClass } from "@/components/ui/pill";

// The browser only uses the public key, with one-time upload links from the server.
const storage = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).storage;

const AT_ONCE = 3;

type Failure = { file: File; reason: string };

/**
 * Drop or pick photos; each is resized in the browser and uploaded straight to
 * Supabase Storage. Keep the page open until it says it's done.
 */
export function PhotoUploader({ target, alt }: { target: UploadTarget; /** Starting description for each new photo; it can be edited later. */ alt: string }) {
  const router = useRouter();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);
  const [failures, setFailures] = useState<Failure[]>([]);
  const [message, setMessage] = useState("");
  const [dragging, setDragging] = useState(false);

  // Warn before closing the tab mid-upload.
  useEffect(() => {
    if (!busy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  async function uploadOne(picked: File) {
    const file = await toUploadable(picked);
    const image = await processImage(file);
    const prepared = await startPhotoUpload(target, {
      name: file.name,
      originalType: file.type,
      thumbType: image.thumb.type,
      webType: image.web.type,
    });
    if (!prepared.ok) throw new Error(prepared.error);
    const { bucket, photoId, thumb, web, original } = prepared.value;

    const store = storage().from(bucket);
    const sends = [
      store.uploadToSignedUrl(thumb.path, thumb.token, image.thumb, { contentType: image.thumb.type, cacheControl: "31536000" }),
      store.uploadToSignedUrl(web.path, web.token, image.web, { contentType: image.web.type, cacheControl: "31536000" }),
      store.uploadToSignedUrl(original.path, original.token, file, { contentType: file.type, cacheControl: "31536000" }),
    ];
    for (const result of await Promise.all(sends)) {
      if (result.error) throw new Error(result.error.message);
    }

    const saved = await finishPhotoUpload(target, {
      photoId,
      width: image.width,
      height: image.height,
      alt,
      blurDataUrl: image.blurDataUrl,
      paths: { thumb: thumb.path, web: web.path, original: original.path },
    });
    if (!saved.ok) throw new Error(saved.error);
  }

  async function upload(list: File[]) {
    const files = list.filter(isAcceptedFile).sort(byFileName);
    const skipped = list.length - files.length;
    if (files.length === 0) {
      setMessage(skipped ? "Those files aren't JPEG, PNG, WebP or HEIC photos, so they can't be uploaded." : "");
      return;
    }

    setBusy(true);
    setFailures([]);
    setDone(0);
    setTotal(files.length);
    setMessage("");

    const failed: Failure[] = [];
    let next = 0;
    // Uploads go in camera order; a few at a time keeps phones responsive.
    const worker = async () => {
      while (next < files.length) {
        const file = files[next++];
        try {
          await uploadOne(file);
        } catch (error) {
          failed.push({ file, reason: error instanceof Error ? error.message : "Upload failed" });
        }
        setDone((n) => n + 1);
      }
    };
    await Promise.all(Array.from({ length: Math.min(AT_ONCE, files.length) }, worker));

    await photoBatchDone(target);
    router.refresh();
    setBusy(false);
    setFailures(failed);
    const added = files.length - failed.length;
    setMessage(
      [
        `${added} ${added === 1 ? "photo" : "photos"} added.`,
        failed.length ? `${failed.length} didn't upload; see below.` : "",
        skipped ? `${skipped} ${skipped === 1 ? "file was" : "files were"} skipped (not JPEG, PNG, WebP or HEIC).` : "",
      ]
        .filter(Boolean)
        .join(" "),
    );
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    if (busy) return;
    void upload(Array.from(event.dataTransfer.files));
  }

  const percent = total ? Math.round((done / total) * 100) : 0;

  return (
    <div className="grid gap-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!busy) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`grid justify-items-center gap-3 rounded-[18px] border-2 border-dashed px-5 py-8 text-center transition-colors ${
          dragging ? "border-ink bg-paper-2" : "border-rule-2 bg-paper/60"
        }`}
      >
        <ImagePlus aria-hidden className="size-8 text-muted" strokeWidth={1.5} />
        {busy ? (
          <div className="grid w-full max-w-sm gap-2" role="status" aria-live="polite">
            <p className="text-sm font-medium">
              Uploading {Math.min(done + 1, total)} of {total}… keep this page open
            </p>
            <div className="h-2 overflow-hidden rounded-full bg-paper-2" aria-hidden>
              <div className="h-full rounded-full bg-ink transition-[width] duration-300" style={{ width: `${percent}%` }} />
            </div>
          </div>
        ) : (
          <>
            <p className="text-sm text-ink-2">Drag photos here, or</p>
            <label htmlFor={inputId} className={pillClass("grad", "min-h-11 cursor-pointer px-6")}>
              Choose photos
            </label>
            <p className="text-xs text-muted">
              JPEG, PNG, WebP or iPhone HEIC (turned into JPEG), up to 50 MB each. They go in file-name order.
            </p>
          </>
        )}
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={ACCEPT_ATTR}
          multiple
          disabled={busy}
          className="visually-hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            void upload(files);
          }}
        />
      </div>

      {message ? (
        <p role="status" className="text-sm text-ink-2">
          {message}
        </p>
      ) : null}

      {failures.length ? (
        <div className="grid gap-2 rounded-[14px] bg-[#fbe9e7] p-4 text-sm">
          <ul className="grid gap-1">
            {failures.map((f) => (
              <li key={f.file.name}>
                <span className="font-medium">{f.file.name}</span>: {f.reason}
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => void upload(failures.map((f) => f.file))} className={pillClass("outline", "min-h-10 justify-self-start px-4")}>
            Try these again
          </button>
        </div>
      ) : null}
    </div>
  );
}
