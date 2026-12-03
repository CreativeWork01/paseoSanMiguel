/**
 * A video turned into an image sequence (see scripts/extract-frames.mjs) and drawn on a
 * canvas, one frame per position, so it can be tied to the scroll: forwards scrolling
 * down, backwards scrolling up. The dishes that put themselves together are played this
 * way (see scripts/extract-dishes.mjs), and so is the turning plate of pupusas, whose
 * frames are cut-outs rendered in 3D (see scripts/extract-pupusa.mjs).
 */

export type Sequence = {
  /** Where in the sequence we are (may be fractional). Tween `frame`, then call `draw`. */
  state: { frame: number };
  draw: (force?: boolean) => void;
  /** Starts fetching the frames (once). `onProgress` gets how many have settled so far. */
  load: (onProgress?: (done: number) => void) => void;
  destroy: () => void;
};

type Options = {
  count: number;
  url: (index: number) => string;
  /**
   * A second canvas that is given the same frame at a few dozen pixels across. Stretched
   * and blurred with CSS, it is the glow around a picture that does not fill the screen.
   */
  glow?: HTMLCanvasElement | null;
  /** Fetch the first frame only (for visitors who asked for no motion). */
  still?: boolean;
  /**
   * False leaves the canvas see-through until its first frame is in (the page shows through
   * it); by default it is opaque, which is a little cheaper to draw.
   */
  opaque?: boolean;
  /** The frames' own width: the canvas is never made larger than this, however big it is drawn. */
  maxWidth?: number;
};

/**
 * The order frames are fetched in: the first one, then every 16th, every 8th, and so on.
 * After a handful of requests the whole sequence can already be scrubbed (coarsely); the
 * frames in between fill in afterwards.
 */
function loadOrder(count: number) {
  const order: number[] = [];
  const seen = new Set<number>();
  for (let step = 16; step >= 1; step /= 2) {
    for (let i = 0; i < count; i += step) {
      if (!seen.has(i)) {
        seen.add(i);
        order.push(i);
      }
    }
  }
  return order;
}

/** Draws an image over the whole canvas (like object-fit: cover). */
function cover(ctx: CanvasRenderingContext2D, image: HTMLImageElement) {
  const { width, height } = ctx.canvas;
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  ctx.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
}

/** True on a slow connection, or when the visitor asked the browser to save data. */
export function slowConnection() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return Boolean(connection?.saveData) || (connection?.effectiveType ? connection.effectiveType !== "4g" : false);
}

/** How many pixels across the glow canvas is. */
const GLOW = 48;

export function createSequence(
  canvas: HTMLCanvasElement,
  { count, url, glow = null, still = false, opaque = true, maxWidth = Infinity }: Options,
): Sequence | null {
  const ctx = canvas.getContext("2d", { alpha: !opaque });
  if (!ctx) return null;
  // The glow is see-through until its first frame is in, so it never shows as a black sheet.
  const glowCtx = glow?.getContext("2d") ?? null;

  const images: (HTMLImageElement | undefined)[] = new Array(count);
  const state = { frame: 0 };
  let drawn = -1;
  let cancelled = false;

  /** The loaded frame closest to the one asked for. */
  const nearest = (index: number) => {
    for (let d = 0; d < count; d++) {
      if (images[index - d]) return index - d;
      if (images[index + d]) return index + d;
    }
    return -1;
  };

  // Frames near the current one are decoded ahead of time, so drawing them never makes
  // the scroll hitch. (The browser may drop decoded frames again; hence the clock.)
  const warmed = new Map<number, number>();
  const warm = (index: number) => {
    const now = performance.now();
    for (let d = -8; d <= 8; d++) {
      const image = images[index + d];
      if (!image || now - (warmed.get(index + d) ?? -1e9) < 4000) continue;
      warmed.set(index + d, now);
      image.decode().catch(() => {});
    }
  };

  /**
   * Always one whole frame, the one nearest the position asked for (or the nearest one
   * already loaded). Two frames are never dissolved into each other: wherever the scroll
   * comes to rest between them, that shows as a soft double image.
   */
  const draw = (force = false) => {
    const wanted = Math.min(count - 1, Math.max(0, Math.round(state.frame)));
    const index = nearest(wanted);
    if (index < 0 || (index === drawn && !force)) return;
    // A see-through canvas may be given cut-out pictures: the frame before must not show through.
    if (!opaque) ctx.clearRect(0, 0, canvas.width, canvas.height);
    cover(ctx, images[index]!);
    if (glowCtx && glowCtx.canvas.width > 1) cover(glowCtx, images[index]!);
    drawn = index;
    warm(wanted);
  };

  const resize = () => {
    let changed = false;
    const wanted = canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2);
    const ratio = wanted > maxWidth ? maxWidth / canvas.clientWidth : wanted / (canvas.clientWidth || 1);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (width && height && (canvas.width !== width || canvas.height !== height)) {
      canvas.width = width;
      canvas.height = height;
      ctx.imageSmoothingQuality = "high";
      changed = true;
    }
    // The glow keeps the proportions of the space it fills; hidden, it is left alone.
    if (glow && glow.clientWidth) {
      const tall = Math.max(2, Math.round((GLOW * glow.clientHeight) / glow.clientWidth));
      if (glow.width !== GLOW || glow.height !== tall) {
        glow.width = GLOW;
        glow.height = tall;
        changed = true;
      }
    }
    if (changed) draw(true);
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  if (glow) observer.observe(glow);

  let started = false;
  const load: Sequence["load"] = (onProgress) => {
    if (started || cancelled) return;
    started = true;
    const order = still ? [0] : loadOrder(count);
    let next = 0;
    let done = 0;

    const pump = () => {
      if (cancelled || next >= order.length) return;
      const index = order[next++];
      const image = new Image();
      image.decoding = "async";
      const settle = (ok: boolean) => {
        if (cancelled) return;
        if (ok) images[index] = image;
        done++;
        onProgress?.(done);
        // A closer frame for the current position may just have arrived.
        if (ok) draw();
        pump();
      };
      image.src = url(index);
      // Resolves once the frame is downloaded and decoded, so it can be drawn at once.
      image.decode().then(
        () => settle(true),
        () => settle(image.complete && image.naturalWidth > 0),
      );
    };
    // A few requests at a time.
    for (let i = 0; i < 6; i++) pump();
  };

  return {
    state,
    draw,
    load,
    destroy: () => {
      cancelled = true;
      observer.disconnect();
    },
  };
}
