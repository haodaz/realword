// Turn the white background of drawn artwork into transparency, so the clay
// figures and objects can sit on any colour. Flood-fills from the image edges
// through near-white pixels (so whites inside the subject, like a t-shirt, stay),
// then softens the edge a little.
//   npx tsx scripts/cutout.ts public/img/interview.png [...more]
import sharp from "sharp";

const NEAR_WHITE = 228; // min channel value counted as background
const MAX_CHROMA = 22;  // max (max-min) channel spread counted as background

export async function cutout(file: string) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const bg = new Uint8Array(w * h);
  // Background colour = median of the border pixels (handles off-white and slightly grey backdrops).
  const border: number[][] = [];
  for (let x = 0; x < w; x += 4) for (const y of [0, h - 1]) { const i = (y * w + x) * 4; border.push([data[i], data[i + 1], data[i + 2]]); }
  for (let y = 0; y < h; y += 4) for (const x of [0, w - 1]) { const i = (y * w + x) * 4; border.push([data[i], data[i + 1], data[i + 2]]); }
  const med = [0, 1, 2].map((c) => border.map((p) => p[c]).sort((p, q) => p - q)[border.length >> 1]);
  const isBg = (i: number) => {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
    const near = Math.abs(r - med[0]) + Math.abs(g - med[1]) + Math.abs(b - med[2]) <= 42;
    const white = Math.min(r, g, b) >= NEAR_WHITE && Math.max(r, g, b) - Math.min(r, g, b) <= MAX_CHROMA;
    return (near || white) && Math.min(r, g, b) >= 170;
  };
  const stack: number[] = [];
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  while (stack.length) {
    const i = stack.pop()!;
    if (bg[i] || !isBg(i)) continue;
    bg[i] = 1;
    const x = i % w, y = (i / w) | 0;
    if (x > 0) stack.push(i - 1);
    if (x < w - 1) stack.push(i + 1);
    if (y > 0) stack.push(i - w);
    if (y < h - 1) stack.push(i + w);
  }
  // Soft edge: pixels next to the background get partial alpha by brightness.
  for (let i = 0; i < w * h; i++) {
    if (bg[i]) { data[i * 4 + 3] = 0; continue; }
    const x = i % w, y = (i / w) | 0;
    const edge = (x > 0 && bg[i - 1]) || (x < w - 1 && bg[i + 1]) || (y > 0 && bg[i - w]) || (y < h - 1 && bg[i + w]);
    if (edge) {
      const m = Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
      data[i * 4 + 3] = Math.max(80, Math.min(255, 255 - (m - 180) * 3));
    }
  }
  await sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toFile(file + ".tmp.png");
  const { renameSync } = await import("node:fs");
  renameSync(file + ".tmp.png", file);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const f of process.argv.slice(2)) await cutout(f).then(() => console.log(`cut out ${f}`));
}
