// Video review thumbnails from the client's YouTube channel → 16:9 WebP (letterbox of 4:3 frames removed).
// Usage: node scripts/optimize-video-thumbs.mjs <dir-with-ID.jpg>
import sharp from "sharp";
import { join, resolve } from "node:path";

const RAW = resolve(process.argv[2] ?? "");
const ids = ["6jTcAKVQqrI", "JUYjsc60I14", "fb4vJ7QiB_Y"];
for (const id of ids) {
  const img = sharp(join(RAW, `${id}.jpg`));
  const { width = 0, height = 0 } = await img.metadata();
  const h = Math.round((width * 9) / 16);
  const top = Math.max(0, Math.round((height - h) / 2));
  const info = await img
    .extract({ left: 0, top, width, height: Math.min(h, height) })
    .resize({ width: 480, withoutEnlargement: true })
    .webp({ quality: 78 })
    .toFile(resolve("public/img", `video-${id}.webp`));
  console.log(id, `${info.width}x${info.height}`, Math.round(info.size / 1024), "KB");
}
