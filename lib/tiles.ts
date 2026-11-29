/**
 * A picture that forms out of the air: tens of thousands of small square tiles, each one a
 * pixel of the picture, drawn with WebGL points in a single call.
 *
 *   progress 0   every tile is off the screen, somewhere beyond its edges, in a dust colour
 *   progress 1   every tile is in its place and the picture is whole
 *
 * In between they fly in on curved paths, each setting off at its own moment, shrinking as
 * they come (they start nearer the eye) and taking on their own colour as they land.
 *
 * The canvas is meant to cover the whole screen, so the tiles really do come from outside
 * it: there is no box whose edge they could be seen crossing. The owner says where the
 * picture's box is on the canvas each time it draws (it may be moving with the page).
 * Used by the loading curtain and by the photos that assemble as they are scrolled to.
 */

const VERTEX = `
attribute vec2 aTarget;
attribute vec3 aColor;
attribute vec4 aRand;
uniform vec2 uCanvas;
uniform vec2 uOrigin;
uniform vec4 uArch;
uniform float uArched;
uniform float uProgress;
uniform float uTime;
uniform float uSize;
uniform vec3 uDustA;
uniform vec3 uDustB;
varying vec3 vColor;
varying float vAlpha;

void main() {
  // Each tile sets off at its own moment and takes 45% of the whole to arrive.
  float t = clamp((uProgress - aRand.x * 0.55) / 0.45, 0.0, 1.0);
  float e = 1.0 - pow(1.0 - t, 3.0);

  vec2 target = aTarget + uOrigin;

  // Where it starts: beyond the edge of the screen, in any direction.
  float angle = aRand.y * 6.2831853;
  vec2 from = uCanvas * 0.5 + vec2(cos(angle), sin(angle)) * uCanvas * 0.5 * (1.48 + aRand.z * 0.6);

  // It does not fly straight: the path bows out to one side and closes in at the end,
  // and the tile wanders a little while it is in the air.
  vec2 path = target - from;
  vec2 p = from + path * e;
  p += vec2(-path.y, path.x) * sin(e * 3.14159265) * (aRand.w - 0.5) * 0.55;
  p += (1.0 - e) * e * 60.0 * vec2(sin(uTime * 0.9 + aRand.w * 40.0), cos(uTime * 0.7 + aRand.z * 40.0));

  // At rest, a picture in an arch shows only the tiles inside the arch.
  float inside = 1.0;
  if (uArched > 0.5) {
    vec2 q = target - uArch.xy;
    inside = step(0.0, q.x) * step(q.x, uArch.z) * step(0.0, q.y) * step(q.y, uArch.w);
    float radius = uArch.z * 0.5;
    if (q.y < radius) inside *= step(distance(q, vec2(radius)), radius);
  }
  vAlpha = smoothstep(0.0, 0.06, t) * mix(1.0, inside, smoothstep(0.5, 0.98, e));

  // In the air it is dust; it takes its own colour as it lands.
  vColor = mix(mix(uDustA, uDustB, step(0.5, aRand.z)), aColor, smoothstep(0.3, 0.95, e));

  gl_Position = vec4(p.x / uCanvas.x * 2.0 - 1.0, 1.0 - p.y / uCanvas.y * 2.0, 0.0, 1.0);
  // Nearer the eye while it flies, so bigger.
  gl_PointSize = uSize * (1.0 + (1.0 - e) * (aRand.w * 2.4 - 0.2));
}`;

const FRAGMENT = `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;
void main() {
  if (vAlpha < 0.01) discard;
  gl_FragColor = vec4(vColor, vAlpha);
}`;

type Colour = [number, number, number];

export type Tiles = {
  /** True once a picture has been laid out. */
  readonly ready: boolean;
  /**
   * Reads `picture` the way CSS would show it in a box of this size (covering it, at this
   * focus point) and lays out about `wanted` tiles over the box. False if it cannot be read.
   */
  load: (picture: HTMLImageElement, box: { width: number; height: number }, focus: [number, number], wanted: number) => boolean;
  /** Matches the canvas to its size on screen. Call when that changes. */
  fit: () => void;
  /**
   * Draws the tiles. `x`, `y`: where the picture's box is on the canvas, in CSS pixels.
   * `arch`: the arch that frames the picture, if any (left, top, width, height on the canvas).
   */
  draw: (progress: number, x: number, y: number, arch?: [number, number, number, number]) => void;
  clear: () => void;
  destroy: () => void;
};

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

export function createTiles(
  canvas: HTMLCanvasElement,
  /** The two colours tiles have while they fly. */
  dust: [Colour, Colour] = [
    [0.76, 0.42, 0.24],
    [0.59, 0.19, 0.12],
  ],
): Tiles | null {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: false });
  const vertex = gl && compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = gl && compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl?.createProgram();
  if (!gl || !vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const u = {
    canvas: uniform("uCanvas"),
    origin: uniform("uOrigin"),
    arch: uniform("uArch"),
    arched: uniform("uArched"),
    progress: uniform("uProgress"),
    time: uniform("uTime"),
    size: uniform("uSize"),
  };
  gl.uniform3f(uniform("uDustA"), ...dust[0]);
  gl.uniform3f(uniform("uDustB"), ...dust[1]);
  const buffer = gl.createBuffer();

  let ratio = 1;
  let width = 0;
  let count = 0;
  let step = 0;
  let ready = false;

  const fit = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    width = w;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.canvas, w, h);
    // A hair larger than the grid, so the settled tiles leave no gaps.
    gl.uniform1f(u.size, step * ratio * 1.12);
  };
  fit();

  const load: Tiles["load"] = (picture, box, focus, wanted) => {
    if (!box.width || !box.height || !picture.naturalWidth) return false;
    step = Math.max(2, Math.sqrt((box.width * box.height) / wanted));
    // Rounded up: the last column and row may hang a little over the edge, never fall short of it.
    const cols = Math.ceil(box.width / step);
    const rows = Math.ceil(box.height / step);

    // The picture, drawn small the way CSS draws it large.
    const sample = document.createElement("canvas");
    sample.width = cols;
    sample.height = rows;
    const ctx = sample.getContext("2d", { willReadFrequently: true });
    if (!ctx) return false;
    const scale = Math.max(cols / picture.naturalWidth, rows / picture.naturalHeight);
    const w = picture.naturalWidth * scale;
    const h = picture.naturalHeight * scale;
    ctx.drawImage(picture, (cols - w) * focus[0], (rows - h) * focus[1], w, h);
    let pixels: Uint8ClampedArray;
    try {
      pixels = ctx.getImageData(0, 0, cols, rows).data;
    } catch {
      return false;
    }

    count = cols * rows;
    const data = new Float32Array(count * 9);
    let seed = 9;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let row = 0, i = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++, i += 9) {
        const pixel = (row * cols + col) * 4;
        data[i] = (col + 0.5) * step;
        data[i + 1] = (row + 0.5) * step;
        data[i + 2] = pixels[pixel] / 255;
        data[i + 3] = pixels[pixel + 1] / 255;
        data[i + 4] = pixels[pixel + 2] / 255;
        data[i + 5] = random();
        data[i + 6] = random();
        data[i + 7] = random();
        data[i + 8] = random();
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const attribute = (name: string, size: number, offset: number) => {
      const location = gl.getAttribLocation(program, name);
      if (location < 0) return;
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, 36, offset);
    };
    attribute("aTarget", 2, 0);
    attribute("aColor", 3, 8);
    attribute("aRand", 4, 20);
    gl.uniform1f(u.size, step * ratio * 1.12);
    ready = true;
    return true;
  };

  return {
    get ready() {
      return ready;
    },
    load,
    fit,
    draw: (progress, x, y, arch) => {
      if (!ready || !width) return;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(u.progress, progress);
      gl.uniform1f(u.time, performance.now() / 1000);
      gl.uniform2f(u.origin, x, y);
      gl.uniform1f(u.arched, arch ? 1 : 0);
      if (arch) gl.uniform4f(u.arch, ...arch);
      gl.drawArrays(gl.POINTS, 0, count);
    },
    clear: () => gl.clear(gl.COLOR_BUFFER_BIT),
    destroy: () => {
      // The context itself is kept: a canvas set up a second time is handed the same one back.
      ready = false;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    },
  };
}
