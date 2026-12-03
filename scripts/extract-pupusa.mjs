// Makes the turning plate of pupusas the page plays with the scroll (components/sections/Pupusa.tsx)
// from the frames rendered in Blender: ./source/pupusa/giro_001.webp … giro_144.webp, 1200×1000,
// on a transparent background. One frame is 2.5° of the turn; over the whole turn one pupusa
// is lifted off the plate and its cheese stretches.
//   npm run pupusa → public/frames/pupusa/{large,small}/0001.webp …, public/frames/pupusa/poster.webp
//                    + content/pupusa.generated.json
//
// Two things are done on the way:
//
//  1. The empty margin is cut off. The render leaves room all round the plate; here the
//     smallest box that holds every frame is found (from the pictures' transparency) and all
//     frames are cut to it, so the picture on the page is the plate and nothing else.
//  2. A lighter set is made for phones and slow connections: every second frame, smaller.
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sources = path.join(root, "source", "pupusa");
if (!existsSync(sources)) throw new Error("The rendered frames are expected in ./source/pupusa (giro_001.webp …).");

const files = readdirSync(sources)
  .filter((name) => /^giro_\d+\.webp$/.test(name))
  .sort()
  .map((name) => path.join(sources, name));
if (!files.length) throw new Error("No giro_###.webp frames in ./source/pupusa.");

/** One set for large screens, a lighter one for phones and slow connections. */
const SETS = [
  { name: "large", every: 1, width: 1100, quality: 80 },
  { name: "small", every: 2, width: 640, quality: 68 },
];
/** Room left round the plate, as a fraction of the box. */
const MARGIN = 0.025;

/** The box (in pixels of the frame) that holds everything that is not transparent. */
async function box(file) {
  const { data, info } = await sharp(file).ensureAlpha().extractChannel("alpha").raw().toBuffer({ resolveWithObject: true });
  let left = info.width;
  let top = info.height;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (data[y * info.width + x] > 10) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  return { left, top, right, bottom, width: info.width, height: info.height };
}

// ── The box that holds every frame, and the plate's own (the first frame is the plate alone). ──
let all = null;
let plate = null;
let frame = { width: 0, height: 0 };
for (const [index, file] of files.entries()) {
  const b = await box(file);
  if (!index) {
    plate = b;
    frame = { width: b.width, height: b.height };
  }
  all = all
    ? { left: Math.min(all.left, b.left), top: Math.min(all.top, b.top), right: Math.max(all.right, b.right), bottom: Math.max(all.bottom, b.bottom) }
    : b;
}
const pad = Math.round(Math.max(all.right - all.left, all.bottom - all.top) * MARGIN);
const crop = {
  left: Math.max(0, all.left - pad),
  top: Math.max(0, all.top - pad),
};
crop.width = Math.min(frame.width, all.right + pad + 1) - crop.left;
crop.height = Math.min(frame.height, all.bottom + pad + 1) - crop.top;
// Even numbers, so the half-size set is cut on whole pixels.
crop.width -= crop.width % 2;
crop.height -= crop.height % 2;
console.log(`frames: ${files.length} · cut to ${crop.width}×${crop.height} at ${crop.left},${crop.top} (of ${frame.width}×${frame.height})`);

// ── The sets ──
const out = path.join(root, "public", "frames", "pupusa");
rmSync(out, { recursive: true, force: true });
const sets = {};
for (const set of SETS) {
  const dir = path.join(out, set.name);
  mkdirSync(dir, { recursive: true });
  const width = Math.min(set.width, crop.width);
  const height = Math.round((width * crop.height) / crop.width);
  let count = 0;
  let bytes = 0;
  for (let i = 0; i < files.length; i += set.every) {
    const target = path.join(dir, `${String(++count).padStart(4, "0")}.webp`);
    await sharp(files[i])
      .extract(crop)
      .resize({ width, height, fit: "fill" })
      .webp({ quality: set.quality, alphaQuality: 90, effort: 5 })
      .toFile(target);
    bytes += statSync(target).size;
  }
  sets[set.name] = { count, width, height };
  console.log(`${set.name}: ${count} frames, ${width}×${height}, ${(bytes / 1048576).toFixed(2)} MB`);
}

// The still shown without motion: the end of the turn, with the cheese stretched.
await sharp(files[files.length - 1])
  .extract(crop)
  .webp({ quality: 86, alphaQuality: 95, effort: 5 })
  .toFile(path.join(out, "poster.webp"));

const fraction = (value) => Number(value.toFixed(4));
writeFileSync(
  path.join(root, "content", "pupusa.generated.json"),
  JSON.stringify(
    {
      version: Date.now().toString(36),
      width: crop.width,
      height: crop.height,
      /** Where the plate is inside the picture, as fractions of it: its middle and its size. */
      plate: {
        x: fraction(((plate.left + plate.right) / 2 - crop.left) / crop.width),
        y: fraction(((plate.top + plate.bottom) / 2 - crop.top) / crop.height),
        width: fraction((plate.right - plate.left) / crop.width),
        height: fraction((plate.bottom - plate.top) / crop.height),
      },
      sets,
    },
    null,
    2,
  ) + "\n",
);
console.log("poster.webp and content/pupusa.generated.json written");
