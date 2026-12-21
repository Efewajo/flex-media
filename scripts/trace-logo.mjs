// Traces the white shapes of public/brand/flexmedia-logo-original.jpg into SVG outlines
// (marching squares + simplification) for the logo intro. Writes components/site/logo-intro-paths.ts.
// Run from the project folder after changing the logo: node scripts/trace-logo.mjs
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(process.cwd() + "/package.json");
const sharp = require("sharp");

const SRC = "public/brand/flexmedia-logo-original.jpg";
const { data, info } = await sharp(SRC).greyscale().blur(1.6).raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && data[y * W + x] > 128 ? 1 : 0;

// Bounding boxes found by scanning rows: mark above the gap, letters below.
function bbox(y0, y1) {
  let minX = W, maxX = 0, minY = H, maxY = 0;
  for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) if (on(x, y)) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  return { minX, maxX, minY, maxY };
}
// Find the empty row band between mark and text.
let split = 0;
for (let y = 900; y < 1000; y++) { let any = false; for (let x = 0; x < W; x++) if (on(x, y)) { any = true; break; } if (!any) { split = y; break; } }

function trace(y0, y1) {
  const segs = new Map(); // key "x,y" -> list of [a,b]
  const lines = [];
  // Corners are pixel centres; edge midpoints in half-pixel units (doubled coords to stay integer).
  for (let y = y0 - 1; y < y1; y++) for (let x = -1; x < W; x++) {
    const tl = on(x, y), tr = on(x + 1, y), br = on(x + 1, y + 1), bl = on(x, y + 1);
    const c = tl * 8 + tr * 4 + br * 2 + bl;
    if (c === 0 || c === 15) continue;
    const T = [2 * x + 1, 2 * y], R = [2 * x + 2, 2 * y + 1], B = [2 * x + 1, 2 * y + 2], L = [2 * x, 2 * y + 1];
    const table = { 1: [[L, B]], 2: [[B, R]], 3: [[L, R]], 4: [[T, R]], 5: [[L, T], [B, R]], 6: [[T, B]], 7: [[L, T]], 8: [[L, T]], 9: [[T, B]], 10: [[T, R], [L, B]], 11: [[T, R]], 12: [[L, R]], 13: [[B, R]], 14: [[L, B]] };
    for (const [a, b] of table[c]) lines.push([a, b]);
  }
  const key = (p) => p[0] + "," + p[1];
  for (const [a, b] of lines) {
    for (const p of [a, b]) { const k = key(p); if (!segs.has(k)) segs.set(k, []); }
    segs.get(key(a)).push(b); segs.get(key(b)).push(a);
  }
  const used = new Set();
  const loops = [];
  for (const [a, b] of lines) {
    const id = key(a) + "|" + key(b);
    if (used.has(id)) continue;
    const loop = [a];
    let cur = b;
    used.add(id); used.add(key(b) + "|" + key(a));
    while (key(cur) !== key(a)) {
      loop.push(cur);
      const nexts = segs.get(key(cur)).filter((n) => !used.has(key(cur) + "|" + key(n)));
      if (!nexts.length) break;
      const n = nexts[0];
      used.add(key(cur) + "|" + key(n)); used.add(key(n) + "|" + key(cur));
      cur = n;
    }
    if (loop.length > 20) loops.push(loop.map(([x, y]) => [x / 2, y / 2]));
  }
  return loops;
}

function rdp(points, eps) {
  if (points.length < 3) return points;
  const [a, b] = [points[0], points[points.length - 1]];
  let max = 0, idx = 0;
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  for (let i = 1; i < points.length - 1; i++) {
    const d = Math.abs(dy * points[i][0] - dx * points[i][1] + b[0] * a[1] - b[1] * a[0]) / len;
    if (d > max) { max = d; idx = i; }
  }
  if (max <= eps) return [a, b];
  return [...rdp(points.slice(0, idx + 1), eps).slice(0, -1), ...rdp(points.slice(idx), eps)];
}
function simplifyLoop(loop, eps) {
  // Split a closed loop at its farthest point so RDP works on two open halves.
  let far = 0, d0 = 0;
  for (let i = 0; i < loop.length; i++) { const d = Math.hypot(loop[i][0] - loop[0][0], loop[i][1] - loop[0][1]); if (d > d0) { d0 = d; far = i; } }
  const a = rdp(loop.slice(0, far + 1), eps), b = rdp([...loop.slice(far), loop[0]], eps);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}

const mark = bbox(0, split), text = bbox(split, H);
const box = { minX: Math.min(mark.minX, text.minX), maxX: Math.max(mark.maxX, text.maxX), minY: mark.minY, maxY: text.maxY };
const pad = 4;
const ox = box.minX - pad, oy = box.minY - pad;
const r = (n) => Math.round(n * 10) / 10;
const toPath = (loop) => "M" + loop.map(([x, y]) => `${r(x - ox)} ${r(y - oy)}`).join("L") + "Z";

const markLoops = trace(mark.minY, mark.maxY + 1).map((l) => simplifyLoop(l, 0.6));
const textLoops = trace(text.minY, text.maxY + 1).map((l) => simplifyLoop(l, 1.1));
// Letters: group loops by letter (left to right); inner holes (A, D) join their letter.
textLoops.sort((p, q) => Math.min(...p.map((v) => v[0])) - Math.min(...q.map((v) => v[0])));
const letters = [];
for (const loop of textLoops) {
  const minX = Math.min(...loop.map((v) => v[0])), maxX = Math.max(...loop.map((v) => v[0]));
  const host = letters.find((l) => minX >= l.minX - 1 && maxX <= l.maxX + 1);
  if (host) host.d += toPath(loop); else letters.push({ minX, maxX, d: toPath(loop) });
}
const vbW = r(box.maxX - box.minX + 2 * pad), vbH = r(box.maxY - box.minY + 2 * pad);
const markD = markLoops.map(toPath);
const out = `/**
 * The Flex Media logo as SVG outlines, traced from public/brand/flexmedia-logo-original.jpg
 * so the intro can draw it. Generated by scripts/trace-logo.mjs; rerun that instead of editing.
 */
export const LOGO_VIEWBOX = "0 0 ${vbW} ${vbH}";
/** The FM monogram (one path per outline). */
export const LOGO_MARK: string[] = ${JSON.stringify(markD, null, 2)};
/** F, L, E, X, M, E, D, I, A in order. */
export const LOGO_LETTERS: string[] = ${JSON.stringify(letters.map((l) => l.d), null, 2)};
`;
fs.writeFileSync("components/site/logo-intro-paths.ts", out);
console.log("split row", split, "viewBox", vbW, vbH, "mark loops", markD.length, "points", markLoops.map((l) => l.length), "letters", letters.length, "bytes", out.length);
