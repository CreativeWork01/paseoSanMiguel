// Turns the videos of the dishes being put together (./source/platos/**.mp4, 16:9, shot on white)
// into the image sequences the page plays with the scroll: one frame per scroll position.
//   npm run dishes                 → public/frames/dishes/<id>/{large,small,poster.webp}
//                                    + content/dishes.generated.json
//   npm run dishes -- --only mares → one dish only (the others keep what they have)
//
// Two things are done to the pictures on the way:
//
//  1. The background is made the colour of the page. The videos are lit from one side, so
//     their white goes from bright to grey across the frame; left like that, the edge of
//     the picture would show as a box on the page. So the light of each video is measured
//     along its borders (where there is only background), a smooth surface is fitted to it,
//     and every frame is divided by that surface and tinted to PAPER. After that the
//     background is one flat colour, the same as the section behind it, and only the plate,
//     its shadow and the food are left standing on the page.
//
//  2. Frames are not taken at even intervals. An ingredient lands in a fraction of a second
//     and then nothing moves for a while; at even intervals the landing would get three
//     frames and the pause thirty. Every frame is measured first (how much the picture
//     changes from one to the next), and frames are picked closer together where it moves.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sources = path.join(root, "source", "platos");
const manifestPath = path.join(root, "content", "dishes.generated.json");

/** The colour of the page under the dishes: --paper in app/globals.css. Keep the two the same. */
const PAPER = [247, 242, 232];

/**
 * The dishes, in the order the page shows them. `file` is the video, inside ./source/platos;
 * `from` and `to` (seconds) cut away the still beginning and end of each video.
 */
const DISHES = [
  { id: "loroco", file: "pupusas/queso-con-loroco.mp4", from: 0.55, to: 6.4 },
  { id: "revuelta", file: "pupusas/revuelta.mp4", from: 0.3, to: 5.3 },
  { id: "bagre", file: "platos/bagre-al-mojo.mp4", from: 0.35, to: 7.1 },
  { id: "carne", file: "platos/carne-asada-con-chorizo.mp4", from: 0.25, to: 6.9 },
  { id: "mares", file: "sopas/7-mares.mp4", from: 0, to: 6.4 },
  { id: "patas", file: "sopas/sopa-de-patas.mp4", from: 0.7, to: 6.4 },
  { id: "res", file: "sopas/sopa-de-res.mp4", from: 0, to: 6.1 },
];

/** One set for large screens, a lighter one for phones and slow connections. */
const SETS = [
  { name: "large", frames: 72, quality: 64, width: 1600 },
  { name: "small", frames: 56, quality: 60, width: 960 },
];

/** How much of the spacing follows the motion (1) and how much stays even in time (0). */
const FOLLOW_MOTION = 0.72;

const ffmpeg = (args) => spawnSync(ffmpegPath, ["-nostdin", "-hide_banner", "-y", ...args], { encoding: "utf8", maxBuffer: 1 << 26 });

if (!existsSync(sources)) throw new Error("The videos of the dishes are expected in ./source/platos.");

const only = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : null;
const previous = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : null;

/* ── Least squares: the surface a + bx + cy + dx² + ey² + fxy through a set of samples. ── */
const terms = (x, y) => [1, x, y, x * x, y * y, x * y];

function solve(matrix, vector) {
  const n = vector.length;
  const m = matrix.map((row, i) => [...row, vector[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) if (Math.abs(m[row][col]) > Math.abs(m[pivot][col])) pivot = row;
    [m[col], m[pivot]] = [m[pivot], m[col]];
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = m[row][col] / m[col][col];
      for (let k = col; k <= n; k++) m[row][k] -= factor * m[col][k];
    }
  }
  return m.map((row, i) => row[n] / row[i]);
}

function fit(samples, channel) {
  const size = 6;
  const matrix = Array.from({ length: size }, () => new Array(size).fill(0));
  const vector = new Array(size).fill(0);
  for (const sample of samples) {
    const t = terms(sample.x, sample.y);
    for (let i = 0; i < size; i++) {
      vector[i] += t[i] * sample.rgb[channel];
      for (let j = 0; j < size; j++) matrix[i][j] += t[i] * t[j];
    }
  }
  return solve(matrix, vector);
}

const at = (surface, x, y) => terms(x, y).reduce((sum, term, i) => sum + term * surface[i], 0);

/**
 * The light of a video: for each colour, a smooth surface over the frame that says how
 * bright the empty background is there. Measured on the border of the picture (top and
 * sides), in the middle value of several frames, so an ingredient passing through is
 * ignored; anything that is not background (a shadow, the rim of a plate) is thrown out
 * and the surface fitted again.
 */
async function light(frames) {
  const W = 192;
  const H = 108;
  const chosen = Array.from({ length: 11 }, (_, i) => frames[Math.round((i / 10) * (frames.length - 1))]);
  const thumbs = [];
  for (const file of chosen) thumbs.push(await sharp(file).resize(W, H, { fit: "fill" }).removeAlpha().raw().toBuffer());

  let samples = [];
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const x = px / (W - 1);
      const y = py / (H - 1);
      const border = y < 0.07 || x < 0.06 || x > 0.94;
      if (!border) continue;
      const rgb = [0, 1, 2].map((channel) => {
        const values = thumbs.map((thumb) => thumb[(py * W + px) * 3 + channel]).sort((a, b) => a - b);
        return values[values.length >> 1];
      });
      // Background is bright and nearly without colour.
      if (Math.min(...rgb) < 196 || Math.max(...rgb) - Math.min(...rgb) > 30) continue;
      samples.push({ x, y, rgb });
    }
  }

  let surfaces = [0, 1, 2].map((channel) => fit(samples, channel));
  for (let round = 0; round < 3; round++) {
    samples = samples.filter((sample) => {
      const off = sample.rgb[1] - at(surfaces[1], sample.x, sample.y);
      return off > -4 && off < 5;
    });
    surfaces = [0, 1, 2].map((channel) => fit(samples, channel));
  }
  return surfaces;
}

/** For every pixel of a picture this size, what each colour is multiplied by. */
function gains(surfaces, width, height) {
  const map = new Float32Array(width * height * 3);
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const x = px / (width - 1);
      const y = py / (height - 1);
      for (let channel = 0; channel < 3; channel++) {
        const gain = PAPER[channel] / at(surfaces[channel], x, y);
        map[(py * width + px) * 3 + channel] = Math.min(1.3, Math.max(0.85, gain));
      }
    }
  }
  return map;
}

async function corrected(file, width, map) {
  const { data, info } = await sharp(file).resize({ width }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i++) data[i] = Math.min(255, Math.round(data[i] * map[i]));
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } });
}

const manifest = {
  aspect: 16 / 9,
  version: Date.now().toString(36),
  paper: `#${PAPER.map((value) => value.toString(16).padStart(2, "0")).join("")}`,
  sets: Object.fromEntries(SETS.map((set) => [set.name, { width: set.width, height: Math.round((set.width * 9) / 16) }])),
  dishes: only && previous ? previous.dishes : {},
};

for (const dish of DISHES) {
  if (only && dish.id !== only) continue;
  const video = path.join(sources, dish.file);
  if (!existsSync(video)) throw new Error(`The video of "${dish.id}" is expected at ./source/platos/${dish.file}.`);

  // ── 1. Every frame of the part that is kept, as near-lossless JPEGs ──
  const tmp = mkdtempSync(path.join(tmpdir(), "psm-dish-"));
  const run = ffmpeg(["-ss", String(dish.from), "-i", video, "-t", String(dish.to - dish.from), "-q:v", "2", path.join(tmp, "%04d.jpg")]);
  if (run.status !== 0) throw new Error(`ffmpeg failed for ${dish.id}:\n${run.stderr.slice(-800)}`);
  const all = readdirSync(tmp).filter((file) => file.endsWith(".jpg")).sort().map((file) => path.join(tmp, file));
  const fps = Number(/([\d.]+) fps/.exec(run.stderr)?.[1] ?? 24);

  // ── 2. How much the picture changes from each frame to the next ──
  const thumbs = [];
  for (const file of all) thumbs.push(await sharp(file).resize(96, 54, { fit: "fill" }).greyscale().raw().toBuffer());
  const change = [0];
  for (let i = 1; i < thumbs.length; i++) {
    let sum = 0;
    for (let p = 0; p < thumbs[i].length; p++) sum += Math.abs(thumbs[i][p] - thumbs[i - 1][p]);
    change.push(sum / thumbs[i].length);
  }
  const average = change.reduce((a, b) => a + b, 0) / (change.length - 1);
  const travelled = [0];
  for (let i = 1; i < change.length; i++) travelled.push(travelled[i - 1] + FOLLOW_MOTION * (change[i] / average) + (1 - FOLLOW_MOTION));
  const total = travelled[travelled.length - 1];
  const pick = (count) => {
    const picked = [];
    let cursor = 0;
    for (let n = 0; n < count; n++) {
      const target = (n / (count - 1)) * total;
      while (cursor < travelled.length - 1 && travelled[cursor + 1] <= target) cursor++;
      const nearer = cursor < travelled.length - 1 && target - travelled[cursor] > travelled[cursor + 1] - target ? cursor + 1 : cursor;
      if (picked[picked.length - 1] !== nearer) picked.push(nearer);
    }
    return picked;
  };

  // ── 3. The light of this video, and each set written with it taken out ──
  const surfaces = await light(all);
  const out = path.join(root, "public", "frames", "dishes", dish.id);
  rmSync(out, { recursive: true, force: true });

  const entry = { counts: {}, times: {} };
  const report = [];
  for (const set of SETS) {
    const dir = path.join(out, set.name);
    mkdirSync(dir, { recursive: true });
    const height = Math.round((set.width * 9) / 16);
    const map = gains(surfaces, set.width, height);
    const picked = pick(set.frames);
    let bytes = 0;
    for (const [i, frame] of picked.entries()) {
      const target = path.join(dir, `${String(i + 1).padStart(4, "0")}.webp`);
      await (await corrected(all[frame], set.width, map)).webp({ quality: set.quality, effort: 5 }).toFile(target);
      bytes += statSync(target).size;
    }
    entry.counts[set.name] = picked.length;
    // The moment of the video (seconds) each frame comes from; the captions are timed against this.
    entry.times[set.name] = picked.map((frame) => Number((dish.from + frame / fps).toFixed(3)));
    report.push(`${set.name} ${picked.length} frames ${(bytes / 1048576).toFixed(1)} MB`);

    if (set === SETS[0]) {
      // The finished dish, for visitors who asked for no motion (and for anything that reads the page without script).
      const last = await corrected(all[all.length - 1], set.width, map);
      await last.clone().webp({ quality: 74, effort: 5 }).toFile(path.join(out, "poster.webp"));
      entry.posterBlur = `data:image/webp;base64,${(await last.clone().resize(24).webp({ quality: 40 }).toBuffer()).toString("base64")}`;
    }
  }
  manifest.dishes[dish.id] = entry;
  rmSync(tmp, { recursive: true, force: true });
  console.log(`${dish.id}: ${all.length} frames in the cut · ${report.join(" · ")}`);
}

writeFileSync(manifestPath, JSON.stringify(manifest) + "\n");
console.log("content/dishes.generated.json written");
