// Writes the page sizes and the lightbox original next to a source image.
// assets/ladu.png → assets/ladu/512.avif, 1024.avif, 1536.avif, full.avif
//
// Widths match the page: 512, and the 2× and 3× sources. Height follows
// the source aspect ratio. full.avif keeps the original pixel size.

import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const widths = [512, 1024, 1536];
const sources = process.argv.slice(2);

if (sources.length === 0) {
  console.error("usage: node encode-progressive.mjs <image> [image...]");
  process.exit(1);
}

const avif = {
  quality: 70,
  effort: 6,
  chromaSubsampling: "4:4:4",
};

for (const source of sources) {
  const parsed = path.parse(source);
  const dir = path.join(parsed.dir, parsed.name);
  await mkdir(dir, { recursive: true });

  const meta = await sharp(source).metadata();
  const ratio = meta.height / meta.width;

  for (const width of widths) {
    const height = Math.round(width * ratio);
    const out = path.join(dir, `${width}.avif`);
    await sharp(source).resize(width, height, { fit: "fill" }).avif(avif).toFile(out);
    console.log(`${out}  ${width}x${height}`);
  }

  const full = path.join(dir, "full.avif");
  await sharp(source).avif(avif).toFile(full);
  console.log(`${full}  ${meta.width}x${meta.height}`);
}
