/**
 * Makes the smaller copies of a photo in the browser, before uploading, so the
 * server never has to process big files:
 *   - thumb: ~800px long edge, for grids
 *   - web:   ~2048px long edge, for the full-screen viewer and phone downloads
 *   - blur:  a tiny preview shown while the photo loads
 * The original file is uploaded untouched.
 */

export type ProcessedImage = {
  width: number;
  height: number;
  thumb: Blob;
  web: Blob;
  blurDataUrl: string;
};

export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

function canvasOf(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** Shrinks in halving steps, which looks much sharper than one big jump. */
function scaleDown(source: CanvasImageSource, width: number, height: number, longEdge: number) {
  const target = Math.min(1, longEdge / Math.max(width, height));
  const goalW = Math.max(1, Math.round(width * target));
  const goalH = Math.max(1, Math.round(height * target));

  let current: CanvasImageSource = source;
  let w = width;
  let h = height;
  while (w / 2 > goalW && h / 2 > goalH) {
    w = Math.round(w / 2);
    h = Math.round(h / 2);
    const step = canvasOf(w, h);
    const ctx = step.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(current, 0, 0, w, h);
    current = step;
  }
  const out = canvasOf(goalW, goalH);
  const ctx = out.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(current, 0, 0, goalW, goalH);
  return out;
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

/** WebP where the browser can make it (smaller), JPEG otherwise. */
async function encode(canvas: HTMLCanvasElement, quality: number) {
  const webp = await toBlob(canvas, "image/webp", quality);
  if (webp && webp.type === "image/webp") return webp;
  const jpeg = await toBlob(canvas, "image/jpeg", quality);
  if (!jpeg) throw new Error("This browser couldn't resize the photo.");
  return jpeg;
}

export async function processImage(file: File): Promise<ProcessedImage> {
  // Applies the camera's rotation, so portrait photos stay upright.
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const { width, height } = bitmap;
    const web = await encode(scaleDown(bitmap, width, height, 2048), 0.86);
    const thumb = await encode(scaleDown(bitmap, width, height, 800), 0.8);
    const blurDataUrl = scaleDown(bitmap, width, height, 16).toDataURL("image/jpeg", 0.6);
    return { width, height, thumb, web, blurDataUrl };
  } finally {
    bitmap.close();
  }
}

/** Sorts like a camera roll: IMG_2 before IMG_10. */
export function byFileName(a: File, b: File) {
  return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });
}
