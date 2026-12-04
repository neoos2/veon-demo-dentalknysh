// Cuts a tall full-page screenshot into viewport-sized slices for review.
// Usage: node scripts/slice-shot.mjs <in.png> <outdir> [sliceHeightPx]
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { basename, join } from "node:path";

const [, , input, outDir, hArg] = process.argv;
mkdirSync(outDir, { recursive: true });
const meta = await sharp(input).metadata();
const h = Number(hArg) || Math.round(meta.width * 0.65);
const base = basename(input, ".png");
let i = 0;
for (let top = 0; top < meta.height; top += h) {
  const height = Math.min(h, meta.height - top);
  await sharp(input).extract({ left: 0, top, width: meta.width, height }).toFile(join(outDir, `${base}-${String(i).padStart(2, "0")}.png`));
  i++;
}
console.log(`${base}: ${meta.width}x${meta.height} -> ${i} slices`);
