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

/** What the file really is, from its first bytes; the name and type can lie. */
async function sniff(file: File): Promise<"jpeg" | "png" | "webp" | "heic" | "unknown"> {
  const b = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return "png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  if (ascii(4, 8) === "ftyp" && /^(hei|hev|mif|msf|avi)/.test(ascii(8, 12))) return "heic";
  return "unknown";
}

/** Second way to decode, through an <img>; some browsers read files here that createImageBitmap refuses. */
async function decodeWithImg(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return { source: img as CanvasImageSource, width: img.naturalWidth, height: img.naturalHeight, close() {} };
  } finally {
    URL.revokeObjectURL(url);
  }
}

const HEIC_TYPES = ["image/heic", "image/heif", "image/heic-sequence", "image/heif-sequence"];

/** Whether to let a picked file through: a photo type we take, or an iPhone HEIC (Windows often gives those no type). */
export function isAcceptedFile(file: File) {
  return ACCEPTED_TYPES.includes(file.type) || HEIC_TYPES.includes(file.type) || /\.hei[cf]$/i.test(file.name);
}

/** What the file picker offers. */
export const ACCEPT_ATTR = [...ACCEPTED_TYPES, "image/heic", "image/heif", ".heic", ".heif"].join(",");

/**
 * The file to upload: the photo as it is, or, for an iPhone HEIC (even one named
 * .jpg), a full-size JPEG made from it, so every browser and client can open it.
 * The converter is large, so it only loads when a HEIC photo turns up.
 */
export async function toUploadable(file: File): Promise<File> {
  const kind = await sniff(file);
  if (kind === "jpeg" || kind === "png" || kind === "webp") return file;
  if (kind === "unknown") throw new Error("This file isn't a JPEG, PNG, WebP or HEIC photo, whatever its name says.");

  let jpeg: Blob;
  try {
    const { heicTo } = await import("heic-to/next");
    jpeg = await heicTo({ blob: file, type: "image/jpeg", quality: 0.92 });
  } catch {
    throw new Error("This HEIC photo couldn't be converted. Export it as a JPEG and try again.");
  }
  const name = file.name.replace(/\.(hei[cf]|jpe?g)$/i, "") + ".jpg";
  return new File([jpeg], name, { type: "image/jpeg", lastModified: file.lastModified });
}

async function decode(file: File) {
  try {
    // Applies the camera's rotation, so portrait photos stay upright.
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    return { source: bitmap as CanvasImageSource, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
  } catch {
    try {
      return await decodeWithImg(file);
    } catch {
      throw new Error("This photo looks damaged or only partly copied. Try exporting or copying it again.");
    }
  }
}

export async function processImage(file: File): Promise<ProcessedImage> {
  const image = await decode(file);
  try {
    const { source, width, height } = image;
    const web = await encode(scaleDown(source, width, height, 2048), 0.86);
    const thumb = await encode(scaleDown(source, width, height, 800), 0.8);
    const blurDataUrl = scaleDown(source, width, height, 16).toDataURL("image/jpeg", 0.6);
    return { width, height, thumb, web, blurDataUrl };
  } finally {
    image.close();
  }
}

/** Sorts like a camera roll: IMG_2 before IMG_10. */
export function byFileName(a: File, b: File) {
  return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });
}
