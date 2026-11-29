// Builds the web copies of the client's photos (./IMG is never modified).
//   npm run images → public/images/<name>.webp + content/images.generated.json
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const img = (name) => path.join(root, "IMG", `WhatsApp Image 2026-11-26 at ${name}.jpeg`);

/** Which original becomes which picture on the site. */
const PHOTOS = {
  facade: img("00.07.20 (1)"),
  door: img("00.07.20 (2)"),
  aisle: img("00.07.20 (4)"),
  booths: img("00.07.20 (6)"),
  counter: img("00.07.20 (7)"),
  patio: img("00.07.19 (3)"),
  sign: img("00.07.19 (1)"),
  corner: img("00.07.18 (1)"),
  street: img("00.07.17 (1)"),
  pupusas: path.join(root, "IMG", "Menu", "WhatsApp Image 2026-11-26 at 00.08.35 (5).jpeg"),
};

const out = path.join(root, "public", "images");
mkdirSync(out, { recursive: true });
const manifest = {};

for (const [name, file] of Object.entries(PHOTOS)) {
  const base = sharp(file).rotate();
  const info = await base
    .clone()
    .resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80, effort: 5 })
    .toFile(path.join(out, `${name}.webp`));
  const blur = await base.clone().resize(24).webp({ quality: 40 }).toBuffer();
  manifest[name] = {
    src: `/images/${name}.webp`,
    width: info.width,
    height: info.height,
    blurDataURL: `data:image/webp;base64,${blur.toString("base64")}`,
  };
  console.log(name, `${info.width}x${info.height}`, `${(info.size / 1024).toFixed(0)} KB`);
}

mkdirSync(path.join(root, "content"), { recursive: true });
writeFileSync(path.join(root, "content", "images.generated.json"), JSON.stringify(manifest, null, 2) + "\n");
