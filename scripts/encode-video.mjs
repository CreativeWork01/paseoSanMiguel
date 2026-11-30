// Makes everything the site needs from the hero video (source/hero.mp4, a 4K master): the
// film that opens the page, and the still pictures taken from its first frame.
//   npm run video
//
//   public/video/hero.mp4                 the whole 16:9 picture, for screens wider than tall
//   public/video/hero-large.mp4           the same, sharper, for screens too big for it (see Hero.tsx)
//   public/video/hero-upright.mp4         its middle strip only, which is all an upright phone shows
//   public/video/hero-poster.webp         the first frame of each, shown until the film has loaded
//   public/video/hero-upright-poster.webp
//   public/og.jpg                         the picture shown when the site is shared (1200×630)
//   content/video.generated.json          the film's length, a tiny blurred first frame to inline,
//                                         and a version that goes on the end of every address
//                                         above, so a re-cut film is never mistaken for a cached one
//
// The films are H.264 without sound, with the index at the front so they start before they
// have fully arrived. Only the first LENGTH seconds of the source are kept: the film ends
// just inside the door, with the counter in sight.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sources = path.join(root, "source");
const source = path.join(sources, "hero.mp4");
if (!existsSync(source)) throw new Error("The hero video is expected at ./source/hero.mp4.");

const out = path.join(root, "public", "video");
mkdirSync(out, { recursive: true });

/** How many seconds of the source are kept, from its start. */
const LENGTH = 4;
/** How much of the frame's width an upright screen is given: its middle strip. */
const STRIP = "trunc(ih*0.62/2)*2";

const ffmpeg = (args) => spawnSync(ffmpegPath, ["-hide_banner", "-y", ...args], { encoding: "utf8", maxBuffer: 1 << 26 });

const info = ffmpeg(["-i", source]).stderr;
const length = /Duration: (\d+):(\d+):([\d.]+)/.exec(info);
if (!length) throw new Error("Could not read the video:\n" + info);
const duration = Number(Math.min(LENGTH, +length[1] * 3600 + +length[2] * 60 + +length[3]).toFixed(2));

// ── The films ──
const COPIES = [
  { name: "hero.mp4", filter: "scale=1920:-2", crf: 26 },
  { name: "hero-large.mp4", filter: "scale=2560:-2", crf: 25 },
  { name: "hero-upright.mp4", filter: `crop=${STRIP}:ih,scale=1080:-2`, crf: 27 },
];
for (const copy of COPIES) {
  const target = path.join(out, copy.name);
  const run = ffmpeg(["-i", source, "-t", String(duration), "-vf", copy.filter, "-c:v", "libx264", "-preset", "slow", "-crf", String(copy.crf), "-pix_fmt", "yuv420p", "-an", "-movflags", "+faststart", target]);
  if (run.status !== 0) throw new Error(`ffmpeg failed for ${copy.name}:\n${run.stderr.slice(-800)}`);
  console.log(`${copy.name}: ${(statSync(target).size / 1048576).toFixed(2)} MB`);
}

// ── The stills, from the first frame ──
const tmp = mkdtempSync(path.join(tmpdir(), "psm-video-"));
const first = path.join(tmp, "first.png");
// (The master is 10-bit; the stills are made from an ordinary 8-bit picture.)
const grab = ffmpeg(["-i", source, "-frames:v", "1", "-pix_fmt", "rgb24", first]);
if (grab.status !== 0) throw new Error("Could not take the first frame:\n" + grab.stderr.slice(-800));
const { width, height } = await sharp(first).metadata();
const strip = Math.round((height * 0.62) / 2) * 2;

await sharp(first).resize({ width: 1920 }).webp({ quality: 72, effort: 5 }).toFile(path.join(out, "hero-poster.webp"));
await sharp(first)
  .extract({ left: Math.round((width - strip) / 2), top: 0, width: strip, height })
  .resize({ width: 1080 })
  .webp({ quality: 72, effort: 5 })
  .toFile(path.join(out, "hero-upright-poster.webp"));
await sharp(first).resize(1200, 630, { fit: "cover" }).jpeg({ quality: 84 }).toFile(path.join(root, "public", "og.jpg"));
const blur = await sharp(first).resize(32).webp({ quality: 40 }).toBuffer();
rmSync(tmp, { recursive: true, force: true });

writeFileSync(
  path.join(root, "content", "video.generated.json"),
  JSON.stringify({ duration, version: Date.now().toString(36), placeholder: `data:image/webp;base64,${blur.toString("base64")}` }, null, 2) + "\n",
);
console.log(`${duration} s (the first ${LENGTH} s of the source); posters, og.jpg and content/video.generated.json written`);
