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
//   content/video.generated.json          the film's length, how it ends (how fast the camera is
//                                         still closing in at the cut, per second as a natural
//                                         logarithm, and on which point of the picture), a tiny
//                                         blurred first frame to inline, and a version that goes
//                                         on the end of every address above, so a re-cut film is
//                                         never mistaken for a cached one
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

// ── How the film ends ──
// The cut falls while the camera is still walking in, so the film alone would stop dead.
// Its last frames are compared, a pair at a time: patches of one frame are looked for in the
// next, and from how far each has moved comes how fast the picture is growing and away from
// which point (the place the camera is heading for). The page carries that movement on past
// the last frame and brakes it: see Hero.tsx.
const closing = (() => {
  const still = { speed: 0, wide: [0.5, 0.5], upright: [0.5, 0.5] };
  const W = 512;
  const H = Math.round((W * height) / width / 2) * 2;
  const fps = Number(/([\d.]+) fps/.exec(info)?.[1] ?? 24);
  const raw = spawnSync(
    ffmpegPath,
    ["-hide_banner", "-sseof", "-0.4", "-i", path.join(out, "hero.mp4"), "-vf", `scale=${W}:${H},format=gray`, "-f", "rawvideo", "-"],
    { maxBuffer: 1 << 28 },
  ).stdout;
  const frames = [];
  for (let at = 0; at + W * H <= raw.length; at += W * H) frames.push(raw.subarray(at, at + W * H));
  const last = frames.slice(-7);
  if (last.length < 2) return still;

  /** A patch is 37 pixels square, and is looked for up to 14 pixels away. */
  const HALF = 18;
  const REACH = 14;
  const moved = (a, b, cx, cy) => {
    let best = [0, 0, Infinity];
    for (let dy = -REACH; dy <= REACH; dy++) {
      for (let dx = -REACH; dx <= REACH; dx++) {
        let sum = 0;
        for (let y = -HALF; y <= HALF; y += 2) for (let x = -HALF; x <= HALF; x += 2) sum += Math.abs(a[(cy + y) * W + cx + x] - b[(cy + y + dy) * W + cx + x + dx]);
        if (sum < best[2]) best = [dx, dy, sum];
      }
    }
    return best;
  };
  const edge = HALF + REACH + 2;
  const across = [];
  const down = [];
  for (let i = 1; i < last.length; i++) {
    for (let row = 0; row < 5; row++) {
      for (let column = 0; column < 9; column++) {
        const cx = Math.round(edge + (column * (W - 2 * edge)) / 8);
        const cy = Math.round(edge + (row * (H - 2 * edge)) / 4);
        const [dx, dy] = moved(last[i - 1], last[i], cx, cy);
        if (Math.abs(dx) === REACH || Math.abs(dy) === REACH) continue; // it ran off the search: not a match
        across.push([cx, dx]);
        down.push([cy, dy]);
      }
    }
  }
  /** moved = rate × (place − the point that stays still), by least squares. */
  const fit = (points) => {
    const mean = (of) => points.reduce((sum, point) => sum + of(point), 0) / points.length;
    const place = mean((point) => point[0]);
    const shift = mean((point) => point[1]);
    const rate =
      points.reduce((sum, point) => sum + (point[0] - place) * (point[1] - shift), 0) /
      points.reduce((sum, point) => sum + (point[0] - place) ** 2, 0);
    return { rate, still: place - shift / rate };
  };
  if (across.length < 20) return still;
  const x = fit(across);
  const y = fit(down);
  // Hardly moving (under a third of a per cent a frame), or not closing in: nothing to carry on.
  if (!(x.rate > 0.003 && y.rate > 0.003)) return still;
  const within = (part) => Number(Math.min(1, Math.max(0, part)).toFixed(3));
  return {
    speed: Number((Math.log(1 + (x.rate + y.rate) / 2) * fps).toFixed(3)),
    wide: [within(x.still / W), within(y.still / H)],
    // The same point, counted across the middle strip.
    upright: [within(0.5 + ((x.still / W - 0.5) * width) / strip), within(y.still / H)],
  };
})();

writeFileSync(
  path.join(root, "content", "video.generated.json"),
  JSON.stringify({ duration, closing, version: Date.now().toString(36), placeholder: `data:image/webp;base64,${blur.toString("base64")}` }, null, 2) + "\n",
);
console.log(`${duration} s (the first ${LENGTH} s of the source); posters, og.jpg and content/video.generated.json written`);
console.log(
  closing.speed
    ? `at the cut the camera is still closing in: ×${Math.exp(closing.speed).toFixed(2)} a second, on a point ${Math.round(closing.wide[0] * 100)}% across and ${Math.round(closing.wide[1] * 100)}% down`
    : "at the cut the camera is at rest",
);
