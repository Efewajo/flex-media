import type { Photo } from "@/lib/types";

/**
 * Builds a placeholder Photo from picsum.photos. Real photos will come from
 * Cloudflare R2 with the same fields, so nothing that uses a Photo changes.
 */

type Shape = "portrait" | "landscape" | "tall" | "square";

const ORIGINAL: Record<Shape, [number, number]> = {
  portrait: [3200, 4800], // 2:3
  landscape: [4800, 3200], // 3:2
  tall: [3840, 4800], // 4:5
  square: [4000, 4000],
};

// Muted tones for the loading placeholder, standing in for a real blur
// generated from each photo at upload time.
const TONES = ["#d8d8d5", "#cbcbc8", "#bfbfbc", "#d2d2cf", "#c4c4c1", "#e0e0dd"];

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function scaled([w, h]: [number, number], longEdge: number): [number, number] {
  const k = longEdge / Math.max(w, h);
  return [Math.round(w * k), Math.round(h * k)];
}

function tinySvg(tone: string, w: number, h: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="${tone}"/></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

export function makePhoto(seed: string, shape: Shape, alt: string): Photo {
  const h = hash(seed);
  const original = ORIGINAL[shape];
  const [tw, th] = scaled(original, 600);
  const [ww, wh] = scaled(original, 2048);
  const src = (w: number, ht: number) => `https://picsum.photos/seed/${seed}/${w}/${ht}`;

  const megapixels = (original[0] * original[1]) / 1_000_000;
  const jitter = 0.85 + (h % 30) / 100; // 0.85 to 1.14

  return {
    id: seed,
    alt,
    width: original[0],
    height: original[1],
    thumbUrl: src(tw, th),
    webUrl: src(ww, wh),
    originalUrl: src(original[0], original[1]),
    webSizeBytes: Math.round(ww * wh * 0.13 * jitter),
    originalSizeBytes: Math.round(megapixels * 1_000_000 * 0.55 * jitter),
    blurDataURL: tinySvg(TONES[h % TONES.length], 4, 4),
  };
}

/** A repeating mix of orientations, so grids look like a real shoot. */
const MIX: Shape[] = ["portrait", "landscape", "portrait", "tall", "landscape", "portrait", "square", "landscape", "tall", "portrait", "landscape", "portrait"];

export function makeSet(prefix: string, count: number, altFor: (n: number) => string): Photo[] {
  return Array.from({ length: count }, (_, i) =>
    makePhoto(`${prefix}-${i + 1}`, MIX[i % MIX.length], altFor(i + 1)),
  );
}
