// Converts client photos (downloaded from the client's own site) into WebP for the demo.
// Usage: node scripts/optimize-images.mjs <raw-dir>   → writes public/img/*.webp
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

const RAW = resolve(process.argv[2] ?? "");
const OUT = resolve("public/img");
mkdirSync(OUT, { recursive: true });

/** crop: [left, top, width, height] in source pixels; widths: output widths */
const jobs = [
  { src: "team.jpg", name: "team", crop: [0, 170, 1800, 900], widths: [1600, 1000, 640] },
  { src: "doc-ii.jpg", name: "likar-igor-igorovych", crop: [0, 60, 950, 1188], widths: [760, 480] },
  { src: "doc-iv.jpg", name: "likar-igor-vitaliiovych", crop: [0, 60, 950, 1188], widths: [480] },
  { src: "impl-1.jpg", name: "impl-1", widths: [500] },
  { src: "impl-2.jpg", name: "impl-2", widths: [500] },
  { src: "impl-3.jpg", name: "impl-3", widths: [500] },
  { src: "vin-1.jpg", name: "vin-1", widths: [650, 480] },
  { src: "vin-2.jpg", name: "vin-2", widths: [550, 480] },
  { src: "vin-3.jpg", name: "vin-3", widths: [800, 480] },
  { src: "microscope.jpg", name: "mikroskop", crop: [0, 45, 1080, 810], widths: [1080, 720] },
  { src: "entrance.png", name: "vkhid", crop: [0, 4, 500, 625], widths: [500] },
  { src: "reception.jpg", name: "retseptsiia", crop: [0, 100, 500, 625], widths: [500] },
  { src: "cabinet.jpg", name: "kabinet", crop: [0, 68, 500, 625], widths: [500] },
  { src: "sterile.webp", name: "sterylizatsiia", crop: [0, 30, 750, 938], widths: [600] },
];

for (const j of jobs) {
  for (const w of j.widths) {
    let img = sharp(join(RAW, j.src)).rotate();
    if (j.crop) {
      const [left, top, width, height] = j.crop;
      img = img.extract({ left, top, width, height });
    }
    const info = await img
      .resize({ width: w, withoutEnlargement: true })
      .webp({ quality: 78 })
      .toFile(join(OUT, `${j.name}-${w}.webp`));
    console.log(`${j.name}-${w}.webp ${info.width}x${info.height} ${Math.round(info.size / 1024)} KB`);
  }
}

const logo = await sharp(join(RAW, "logo.png")).png({ compressionLevel: 9 }).toFile(join(OUT, "logo.png"));
console.log(`logo.png ${logo.width}x${logo.height} ${Math.round(logo.size / 1024)} KB`);
