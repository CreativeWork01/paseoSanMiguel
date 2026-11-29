// Turns the video of the dining room (source/hf_*.mp4, upright 9:16) into the image
// sequence the walk through the room draws on a canvas, one frame per scroll position.
//   npm run frames            → public/frames/{inside,inside-small} + content/inside.generated.json
//   npm run frames -- --probe → only prints what ffmpeg sees in the video
//
// Frames are not taken at even intervals. The camera moves slowly in places and swings
// quickly in others; at even intervals a swing would get a handful of frames and jump on
// screen. So every frame of the video is measured first (how much the picture changes from
// one to the next), and frames are picked closer together where it moves fast. Scrolling
// then feels like one steady walk.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sources = path.join(root, "source");

/** One set for tall or dense screens, a lighter one for the rest. */
const SETS = [
  { name: "inside", frames: 118, quality: 50, width: 720 },
  { name: "inside-small", frames: 96, quality: 48, width: 540 },
];

/** How much of the spacing follows the motion (1) and how much stays even in time (0). */
const FOLLOW_MOTION = 0.62;

function ffmpeg(args) {
  const run = spawnSync(ffmpegPath, args, { encoding: "utf8", maxBuffer: 1 << 26 });
  return run.stderr + run.stdout;
}

const name = readdirSync(sources).find((file) => /^hf_.*\.mp4$/i.test(file));
if (!name) throw new Error("Video of the dining room (hf_*.mp4) not found in ./source.");
const video = path.join(sources, name);

const info = ffmpeg(["-hide_banner", "-i", video]);
const duration = /Duration: (\d+):(\d+):([\d.]+)/.exec(info);
const stream = /Video: .*?(\d{3,5})x(\d{3,5}).*?([\d.]+) fps/.exec(info);
if (!duration || !stream) throw new Error("Could not read the video:\n" + info);
const seconds = +duration[1] * 3600 + +duration[2] * 60 + +duration[3];
const [width, height, fps] = [+stream[1], +stream[2], +stream[3]];
console.log(`${name}: ${width}x${height}, ${fps} fps, ${seconds.toFixed(2)} s`);
if (process.argv.includes("--probe")) process.exit(0);

// ── 1. Every frame of the video, as near-lossless JPEGs ──
const tmp = mkdtempSync(path.join(tmpdir(), "psm-frames-"));
ffmpeg(["-hide_banner", "-y", "-i", video, "-q:v", "2", path.join(tmp, "%04d.jpg")]);
const all = readdirSync(tmp).filter((file) => file.endsWith(".jpg")).sort().map((file) => path.join(tmp, file));
console.log(`${all.length} frames in the video`);

// ── 2. How much the picture changes from each frame to the next ──
const thumbs = [];
for (const file of all) thumbs.push(await sharp(file).resize(64, 36, { fit: "fill" }).greyscale().raw().toBuffer());
const change = [0];
for (let i = 1; i < thumbs.length; i++) {
  let sum = 0;
  for (let p = 0; p < thumbs[i].length; p++) sum += Math.abs(thumbs[i][p] - thumbs[i - 1][p]);
  change.push(sum / thumbs[i].length);
}
const average = change.reduce((a, b) => a + b, 0) / (change.length - 1);
// Distance travelled up to each frame: part motion, part plain time.
const travelled = [0];
for (let i = 1; i < change.length; i++) {
  travelled.push(travelled[i - 1] + FOLLOW_MOTION * (change[i] / average) + (1 - FOLLOW_MOTION));
}
const total = travelled[travelled.length - 1];

/** `count` frames of the video, evenly spaced along the distance travelled. */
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

// ── 3. Write each set ──
// `version` goes on the end of every frame's address. Browsers keep frames for a month
// (see next.config.ts); a new video keeps the same file names, so without this a returning
// visitor would be shown the old one.
const manifest = { aspect: width / height, version: Date.now().toString(36), sets: {} };
for (const set of SETS) {
  const out = path.join(root, "public", "frames", set.name);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });

  const picked = pick(set.frames);
  let bytes = 0;
  let size = null;
  for (const [i, frame] of picked.entries()) {
    const target = path.join(out, `${String(i + 1).padStart(4, "0")}.webp`);
    const result = await sharp(all[frame]).resize({ width: set.width }).webp({ quality: set.quality, effort: 5 }).toFile(target);
    size ??= { width: result.width, height: result.height };
    bytes += statSync(target).size;
  }

  manifest.sets[set.name] = {
    count: picked.length,
    ...size,
    // Where in the video (0–1) each frame comes from; the captions are timed against this.
    times: picked.map((frame) => Number((frame / (all.length - 1)).toFixed(4))),
  };
  console.log(`${set.name}: ${picked.length} frames, ${(bytes / 1048576).toFixed(1)} MB`);
}

// A tiny blurred first frame, inlined in the page so the picture is never empty.
const blur = await sharp(all[0]).resize(32).webp({ quality: 40 }).toBuffer();
manifest.placeholder = `data:image/webp;base64,${blur.toString("base64")}`;

rmSync(tmp, { recursive: true, force: true });
writeFileSync(path.join(root, "content", "inside.generated.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log("content/inside.generated.json written");

// For whoever tunes the captions: where a few moments of the video land in the scroll.
const times = Object.values(manifest.sets)[0].times;
const landing = [0.1, 0.25, 0.4, 0.55, 0.65, 0.8].map((moment) => {
  const index = times.findIndex((time) => time >= moment);
  return `${moment} → ${(index / (times.length - 1)).toFixed(2)}`;
});
console.log(`video → scroll: ${landing.join(", ")}`);
