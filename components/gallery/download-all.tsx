"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Check, Download } from "lucide-react";
import { formatBytes } from "@/lib/format";
import { Magnetic, pillClass } from "@/components/ui/pill";

/**
 * "Download all": the client's browser fetches each photo and packs them into
 * a zip itself, so nothing big is stored or processed on the server.
 *
 * - Desktop Chrome and Edge can write straight to a file, so it's one zip of
 *   any size, saved as it downloads.
 * - Other browsers (phones included) hold the zip in memory until it's saved,
 *   so big galleries are split into parts of up to PART_BYTES, saved one by one.
 */

export type ZipItem = { url: string; size: number };

const PART_BYTES = 400 * 1024 * 1024;

type SaveFilePicker = (options: {
  suggestedName: string;
  types: { description: string; accept: Record<string, string[]> }[];
}) => Promise<{ createWritable: () => Promise<WritableStream<Uint8Array>> }>;

function filePicker(): SaveFilePicker | null {
  if (typeof window === "undefined") return null;
  const picker = (window as unknown as { showSaveFilePicker?: SaveFilePicker }).showSaveFilePicker;
  return typeof picker === "function" ? picker.bind(window) : null;
}

const noop = () => () => {};

/** "…/vip-0124-web.webp?token=…" -> "vip-0124-web.webp" */
function fileName(url: string) {
  try {
    return decodeURIComponent(new URL(url).pathname.split("/").pop() || "photo.jpg");
  } catch {
    return "photo.jpg";
  }
}

function slug(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "photos";
}

type Status = { part: number; done: number; total: number } | null;

export function DownloadAll({
  items,
  eventName,
  smaller,
  onLocked,
}: {
  items: ZipItem[];
  eventName: string;
  smaller: boolean;
  /** Set while downloads are locked (no review yet): a tap calls this instead of downloading. */
  onLocked?: () => void;
}) {
  const canStream = useSyncExternalStore(noop, () => filePicker() !== null, () => false);
  const [status, setStatus] = useState<Status>(null);
  const [saved, setSaved] = useState<Set<number>>(new Set());
  const [error, setError] = useState("");

  const totalBytes = items.reduce((n, i) => n + i.size, 0);

  // Numbered names keep the gallery's order and can't clash.
  const named = useMemo(
    () => items.map((item, i) => ({ ...item, name: `${String(i + 1).padStart(3, "0")}-${fileName(item.url)}` })),
    [items],
  );

  const parts = useMemo(() => {
    if (canStream) return [named];
    const out: (typeof named)[] = [];
    let current: typeof named = [];
    let bytes = 0;
    for (const item of named) {
      if (current.length && bytes + item.size > PART_BYTES) {
        out.push(current);
        current = [];
        bytes = 0;
      }
      current.push(item);
      bytes += item.size;
    }
    if (current.length) out.push(current);
    return out;
  }, [named, canStream]);

  const zipName = (part: number) =>
    `${slug(eventName)}${smaller ? "-smaller" : ""}${parts.length > 1 ? `-part-${part + 1}-of-${parts.length}` : ""}.zip`;

  async function* files(list: typeof named, part: number) {
    let done = 0;
    const total = list.reduce((n, i) => n + i.size, 0);
    for (const item of list) {
      const response = await fetch(item.url);
      if (!response.ok || !response.body) throw new Error(`Couldn't fetch ${item.name}`);
      const counter = new TransformStream<Uint8Array, Uint8Array>({
        transform(chunk, controller) {
          done += chunk.byteLength;
          setStatus({ part, done, total });
          controller.enqueue(chunk);
        },
      });
      yield { name: item.name, lastModified: new Date(), input: response.body.pipeThrough(counter) };
    }
  }

  async function save(part: number) {
    if (onLocked) {
      onLocked();
      return;
    }
    if (status) return;
    setError("");
    const list = parts[part];
    const { downloadZip, makeZip } = await import("client-zip");

    try {
      const picker = canStream ? filePicker() : null;
      if (picker) {
        // Ask where to save first (needs the click), then stream straight to disk.
        const handle = await picker({ suggestedName: zipName(part), types: [{ description: "Zip file", accept: { "application/zip": [".zip"] } }] });
        const writable = await handle.createWritable();
        setStatus({ part, done: 0, total: 1 });
        await makeZip(files(list, part)).pipeTo(writable);
      } else {
        setStatus({ part, done: 0, total: 1 });
        const blob = await downloadZip(files(list, part)).blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = zipName(part);
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      }
      setSaved((s) => new Set(s).add(part));
    } catch (e) {
      // Closing the save dialog isn't an error.
      if (!(e instanceof DOMException && e.name === "AbortError")) {
        console.error(e);
        setError("The download stopped. Check your connection and try again; if it keeps failing, reload the page first.");
      }
    } finally {
      setStatus(null);
    }
  }

  const percent = status ? Math.min(100, Math.round((status.done / Math.max(status.total, 1)) * 100)) : 0;

  return (
    <div className="grid content-start gap-3">
      {parts.length <= 1 ? (
        <Magnetic className="justify-self-start">
          <button type="button" onClick={() => save(0)} disabled={!!status} aria-busy={!!status} className={pillClass("grad", "min-h-14 px-7")}>
            {saved.has(0) && !status ? <Check aria-hidden className="size-5" strokeWidth={2} /> : <Download aria-hidden className="size-5" strokeWidth={1.7} />}
            {status ? `Preparing… ${percent}%` : `Download all (${formatBytes(totalBytes)})`}
          </button>
        </Magnetic>
      ) : (
        <div className="grid gap-2">
          <p className="text-sm text-ink-2">
            On this device the photos come in {parts.length} parts. Save each one; together they hold all {items.length} photos.
          </p>
          <ul className="flex flex-wrap gap-2">
            {parts.map((list, i) => {
              const active = status?.part === i;
              const bytes = list.reduce((n, item) => n + item.size, 0);
              return (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => save(i)}
                    disabled={!!status}
                    aria-busy={active}
                    className={pillClass(saved.has(i) ? "outline" : "grad", "min-h-12 px-5")}
                  >
                    {saved.has(i) && !active ? <Check aria-hidden className="size-4" strokeWidth={2} /> : <Download aria-hidden className="size-4" strokeWidth={1.7} />}
                    {active ? `Part ${i + 1}: ${percent}%` : `Part ${i + 1} (${formatBytes(bytes)})`}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <p role="status" aria-live="polite" className="min-h-6 text-sm text-muted">
        {error ? (
          <span className="text-error">{error}</span>
        ) : status ? (
          "Keep this page open until the download finishes."
        ) : saved.size && saved.size === parts.length ? (
          "Saved. Open the zip on your device to see your photos."
        ) : null}
      </p>
    </div>
  );
}
