// Makes the web copies of the hero video, for the version of the hero that plays by itself.
//   npm run video
//
//   public/video/hero.mp4         the whole 16:9 picture, for screens wider than tall
//   public/video/hero-upright.mp4 its middle strip only, which is all an upright phone shows
//
// Both are H.264 without sound, with the index at the front so they start before they
// have fully arrived. The source is the same Exterior_*.mp4 the frame sequences are cut from,
// less its last second (TRIM_END): the film ends as the camera reaches the counter.
//
// Also writes content/video.generated.json: how long the film is, and a version that goes
// on the end of its address so a re-cut film is never mistaken for the one already cached.
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = readdirSync(root).find((name) => /^Exterior_.*\.mp4$/i.test(name));
if (!source) throw new Error("Hero video (Exterior_*.mp4) not found in the project folder.");

const out = path.join(root, "public", "video");
mkdirSync(out, { recursive: true });

/** Seconds taken off the end of the source. */
const TRIM_END = 1;

const info = spawnSync(ffmpegPath, ["-hide_banner", "-i", path.join(root, source)], { encoding: "utf8" }).stderr;
const length = /Duration: (\d+):(\d+):([\d.]+)/.exec(info);
if (!length) throw new Error("Could not read the video:\n" + info);
const duration = Number((+length[1] * 3600 + +length[2] * 60 + +length[3] - TRIM_END).toFixed(2));

const COPIES = [
  { name: "hero.mp4", filter: "scale=1920:-2", crf: 26 },
  // The same strip the "mobile" frame set is cut to (see extract-frames.mjs).
  { name: "hero-upright.mp4", filter: "crop=trunc(ih*0.62/2)*2:ih,scale=720:-2", crf: 27 },
];

for (const copy of COPIES) {
  const target = path.join(out, copy.name);
  const run = spawnSync(
    ffmpegPath,
    ["-hide_banner", "-y", "-i", path.join(root, source), "-t", String(duration), "-vf", copy.filter, "-c:v", "libx264", "-preset", "slow", "-crf", String(copy.crf), "-pix_fmt", "yuv420p", "-an", "-movflags", "+faststart", target],
    { encoding: "utf8", maxBuffer: 1 << 26 },
  );
  if (run.status !== 0) throw new Error(`ffmpeg failed for ${copy.name}:\n${run.stderr.slice(-800)}`);
  console.log(`${copy.name}: ${(statSync(target).size / 1048576).toFixed(2)} MB`);
}

writeFileSync(path.join(root, "content", "video.generated.json"), JSON.stringify({ duration, version: Date.now().toString(36) }, null, 2) + "\n");
console.log(`${duration} s (the source less ${TRIM_END} s); content/video.generated.json written`);
