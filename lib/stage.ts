/**
 * The 3D stage of the site: one pupusa, and the things it is seen with.
 *
 * Everything is made here, in code: there are no model or texture files. The pupusa is a
 * turned profile pushed a little out of round, with a top and a bottom that can come
 * apart to show what is inside; its toasted face is painted on a canvas. Round it are the
 * table it is served on (dark wood, a clay dish, a second pupusa, curtido, salsa), the griddle it
 * is cooked on, the fifteen others it comes with, and a rain of red beans for the end.
 *
 * The stage has no opinions about time: whoever owns it moves the numbers in `state`
 * (usually from a scroll-driven timeline) and calls `render`.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type StageState = {
  /** The camera and what it looks at. */
  cam: { x: number; y: number; z: number; tx: number; ty: number; tz: number };
  pupusa: {
    x: number;
    y: number;
    z: number;
    /** Tilt of the disc. Flat on the table is 0, 0. */
    rx: number;
    rz: number;
    /** How fast it turns about its own axis, in radians a second. */
    spin: number;
    scale: number;
    /** 0 = closed, 1 = top, fillings and bottom apart. */
    explode: number;
    /** 0 = raw masa, 1 = toasted. */
    done: number;
  };
  /** 0 = the table is there, 1 = it has dropped away into the dark. */
  table: number;
  /** 0 = the griddle is away below, 1 = it is under the pupusa. */
  comal: number;
  heat: number;
  steam: number;
  /** The wheel of sixteen: how much of it is there, where its middle is, and how far it has turned. */
  ring: number;
  ringX: number;
  turn: number;
  /** 0–1: the end of the page, where beans fall and nothing else is on stage. */
  finale: number;
};

export type Stage = {
  state: StageState;
  /** The angle between one pupusa of the wheel and the next. */
  step: number;
  render: (time: number, delta: number) => void;
  resize: () => void;
  /** Where the left rim of a layer of the opened pupusa is on screen, in CSS pixels (0 = top … 3 = bottom). */
  layerPoint: (layer: number) => { x: number; y: number };
  setPointer: (x: number, y: number) => void;
  dispose: () => void;
};

const BG = 0x1d120e;
/** Radius and half-thickness of the pupusa. */
const R = 1;
const H = 0.13;
const COUNT = 16;

/** Small seeded generator, so the same pupusa is made every time. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasOf(width: number, height = width) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext("2d")!] as const;
}

function asTexture(canvas: HTMLCanvasElement, renderer: THREE.WebGLRenderer, colour = true) {
  const texture = new THREE.CanvasTexture(canvas);
  if (colour) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return texture;
}

/** The face of a pupusa off the griddle: smooth pale-gold masa, with clusters of small, crisp brown marks. */
function paintPupusa(size: number) {
  const random = seeded(31);
  const [colour, c] = canvasOf(size);
  const [bump, b] = canvasOf(size);
  c.fillStyle = "#e9c88b";
  c.fillRect(0, 0, size, size);
  b.fillStyle = "#808080";
  b.fillRect(0, 0, size, size);

  /** An ellipse with a soft edge. `hard` is how far out it stays solid before it fades (0–1). */
  const spot = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, alpha: number, hard = 0.4, squash = 1, turn = 0) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.scale(1, squash);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgb(${rgb} / ${alpha})`);
    g.addColorStop(hard, `rgb(${rgb} / ${alpha * 0.85})`);
    g.addColorStop(1, `rgb(${rgb} / 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();
  };
  // Uneven masa: lighter and deeper patches, barely there.
  for (let i = 0; i < 36; i++) {
    spot(c, random() * size, random() * size, size * (0.08 + random() * 0.16), random() > 0.5 ? "246 226 176" : "220 180 110", 0.16, 0.3);
  }
  // Where it touched the griddle: a warm patch, and in it a cluster of small crisp marks.
  for (let i = 0; i < 30; i++) {
    const a = random() * Math.PI * 2;
    const d = Math.sqrt(random()) * size * 0.38;
    const x = size / 2 + Math.cos(a) * d;
    const y = size / 2 + Math.sin(a) * d;
    const spread = size * (0.035 + random() * 0.07);
    spot(c, x, y, spread * 1.5, "206 148 72", 0.3, 0.3);
    const marks = 3 + Math.floor(random() * 6);
    for (let k = 0; k < marks; k++) {
      const ox = x + (random() - 0.5) * spread * 2;
      const oy = y + (random() - 0.5) * spread * 2;
      const r = size * (0.012 + random() * 0.03);
      const deep = random() < 0.4;
      spot(c, ox, oy, r, deep ? "98 50 20" : "158 92 38", deep ? 0.85 : 0.7, 0.6, 0.35 + random() * 0.45, random() * Math.PI);
      spot(b, ox, oy, r * 1.2, "172 172 172", 0.6, 0.5);
    }
  }
  // A dusting of flour, and grain.
  for (let i = 0; i < size * 3; i++) {
    const x = random() * size;
    const y = random() * size;
    const light = random() > 0.45;
    c.fillStyle = light ? "rgb(255 246 220 / 0.12)" : "rgb(130 78 34 / 0.08)";
    c.fillRect(x, y, 1 + random() * 2, 1 + random() * 2);
    b.fillStyle = light ? "rgb(255 255 255 / 0.16)" : "rgb(0 0 0 / 0.16)";
    b.fillRect(x, y, 2 + random() * 3, 2 + random() * 3);
  }
  return [colour, bump] as const;
}

/** A dark wooden table top: boards with their own shade, grain, joints and the odd knot. */
function paintWood(size: number) {
  const random = seeded(7);
  const [canvas, c] = canvasOf(size);
  const boards = 6;
  const tall = size / boards;
  for (let i = 0; i < boards; i++) {
    const shade = random();
    c.fillStyle = `rgb(${Math.round(46 + shade * 20)} ${Math.round(25 + shade * 11)} ${Math.round(15 + shade * 7)})`;
    c.fillRect(0, i * tall, size, tall);
    for (let g = 0; g < 230; g++) {
      const y = i * tall + random() * tall;
      const wave = 1 + random() * 5;
      const phase = random() * 6;
      c.strokeStyle = random() > 0.5 ? `rgb(20 10 6 / ${0.05 + random() * 0.12})` : `rgb(150 96 58 / ${0.03 + random() * 0.07})`;
      c.lineWidth = 0.6 + random() * 1.8;
      c.beginPath();
      for (let x = 0; x <= size; x += size / 24) {
        const yy = y + Math.sin(x * 0.004 + phase) * wave;
        if (x === 0) c.moveTo(x, yy);
        else c.lineTo(x, yy);
      }
      c.stroke();
    }
    if (random() < 0.5) {
      const kx = random() * size;
      const ky = i * tall + tall * (0.3 + random() * 0.4);
      for (let k = 6; k > 0; k--) {
        c.strokeStyle = `rgb(18 9 5 / ${0.08 + k * 0.02})`;
        c.lineWidth = 1.4;
        c.beginPath();
        c.ellipse(kx, ky, k * 9, k * 4.5, 0, 0, Math.PI * 2);
        c.stroke();
      }
    }
    // The joint with the next board, and where two lengths meet end to end.
    c.fillStyle = "rgb(12 6 4 / 0.7)";
    c.fillRect(0, i * tall - 1.5, size, 3);
    c.fillStyle = "rgb(190 130 86 / 0.1)";
    c.fillRect(0, i * tall + 1.5, size, 1.5);
    c.fillStyle = "rgb(12 6 4 / 0.55)";
    c.fillRect(size * (0.15 + random() * 0.7), i * tall, 2.5, tall);
  }
  return canvas;
}

/** Red salsa seen from above: its seeds and flecks. */
function paintSalsa() {
  const random = seeded(77);
  const [canvas, c] = canvasOf(256);
  c.fillStyle = "#b9331a";
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    c.fillStyle = random() > 0.6 ? "rgb(238 132 74 / 0.55)" : "rgb(120 22 10 / 0.4)";
    c.beginPath();
    c.arc(random() * 256, random() * 256, 1 + random() * 2.6, 0, Math.PI * 2);
    c.fill();
  }
  return canvas;
}

/** A soft round puff, for steam. */
function paintPuff() {
  const [canvas, c] = canvasOf(128);
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgb(255 255 255 / 0.9)");
  g.addColorStop(0.4, "rgb(255 255 255 / 0.35)");
  g.addColorStop(1, "rgb(255 255 255 / 0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return canvas;
}

/** How far out of round the pupusa is at each angle: it was patted by hand. */
const wobble = (angle: number) => 1 + 0.03 * Math.sin(3 * angle + 1.3) + 0.018 * Math.sin(5 * angle + 4.1) + 0.01 * Math.sin(11 * angle + 0.7);

/** Takes a turned shape and makes it hand-made: out of round, fuller in the middle, a little lumpy. */
function knead(geometry: THREE.BufferGeometry, radius = R, puff = 0.05) {
  const position = geometry.attributes.position as THREE.BufferAttribute;
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    let x = position.getX(i);
    let y = position.getY(i);
    let z = position.getZ(i);
    const k = wobble(Math.atan2(z, x));
    x *= k;
    z *= k;
    const out = Math.min(1, Math.hypot(x, z) / radius);
    if (Math.abs(y) > 0.015) {
      y += Math.sign(y) * puff * (1 - out * out);
      y += 0.008 * Math.sin(x * 7.3 + 1) * Math.cos(z * 6.1 + 2);
    }
    position.setXYZ(i, x, y, z);
    // The face is painted from straight above.
    uv[i * 2] = x / (radius * 2.2) + 0.5;
    uv[i * 2 + 1] = z / (radius * 2.2) + 0.5;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return geometry;
}

/** The profile of half a pupusa (`side` 1 = top, −1 = bottom), from its middle out to the rim. */
function halfProfile(side: 1 | -1) {
  const points = [new THREE.Vector2(0.0001, H * side)];
  const edge = 0.15;
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * (Math.PI / 2);
    points.push(new THREE.Vector2(R - edge + edge * Math.sin(a), H * Math.cos(a) * side));
  }
  return points;
}

export async function createStage(canvas: HTMLCanvasElement): Promise<Stage> {
  const small = window.innerWidth < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setClearColor(BG);
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  const fog = new THREE.Fog(BG, 14, 30);
  scene.fog = fog;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.3;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);

  // ── Light: a warm lamp from the upper left, a glow from behind, and the heat of the griddle. ──
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x2a1814, 0.28));
  const key = new THREE.DirectionalLight(0xffe9cf, 2.9);
  key.position.set(-6.5, 7, 3.5);
  key.castShadow = true;
  key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  key.shadow.camera.left = key.shadow.camera.bottom = -7;
  key.shadow.camera.right = key.shadow.camera.top = 7;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 30;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 5;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xff8a4a, 1.5);
  rim.position.set(5, 3, -6);
  scene.add(rim);
  const fire = new THREE.PointLight(0xff6a2a, 0, 9, 1.6);
  scene.add(fire);

  // ── Textures, all painted here. ──
  const [faceCanvas, bumpCanvas] = paintPupusa(small ? 512 : 1024);
  const face = asTexture(faceCanvas, renderer);
  const bump = asTexture(bumpCanvas, renderer, false);
  const wood = asTexture(paintWood(small ? 1024 : 2048), renderer);
  const salsaMap = asTexture(paintSalsa(), renderer);
  const puff = asTexture(paintPuff(), renderer);

  // ── The pupusa. ──
  const done = { value: 1 };
  const masa = new THREE.MeshStandardMaterial({ map: face, bumpMap: bump, bumpScale: 1.4, roughness: 0.86, side: THREE.DoubleSide });
  // Raw masa is one pale colour; the toasted face comes up through it as it cooks.
  masa.onBeforeCompile = (shader) => {
    shader.uniforms.uDone = done;
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uDone;")
      .replace(
        "#include <map_fragment>",
        "#include <map_fragment>\n  diffuseColor.rgb = mix(mix(vec3(0.86, 0.74, 0.5), diffuseColor.rgb, 0.22), diffuseColor.rgb, uDone);",
      );
  };
  const toasted = new THREE.MeshStandardMaterial({ map: face, bumpMap: bump, bumpScale: 1.4, roughness: 0.86, side: THREE.DoubleSide });
  const inner = new THREE.MeshStandardMaterial({ color: 0xead6a6, roughness: 0.95 });

  const pupusa = new THREE.Group();
  const spinner = new THREE.Group();
  pupusa.add(spinner);
  scene.add(pupusa);

  const cut = (side: 1 | -1) => {
    const disc = new THREE.CircleGeometry(R * 0.985, 72);
    disc.rotateX(side === 1 ? Math.PI / 2 : -Math.PI / 2);
    const position = disc.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < position.count; i++) {
      const k = wobble(Math.atan2(position.getZ(i), position.getX(i)));
      position.setX(i, position.getX(i) * k);
      position.setZ(i, position.getZ(i) * k);
    }
    disc.computeVertexNormals();
    return new THREE.Mesh(disc, inner);
  };
  const half = (side: 1 | -1) => {
    const group = new THREE.Group();
    const shell = new THREE.Mesh(knead(new THREE.LatheGeometry(halfProfile(side), 96)), masa);
    shell.castShadow = shell.receiveShadow = true;
    group.add(shell, cut(side));
    return group;
  };
  const top = half(1);
  const bottom = half(-1);

  const layer = (radius: number, thick: number, colour: number, roughness: number, seed: number) => {
    const geometry = new THREE.CylinderGeometry(radius, radius * 0.97, thick, 72, 1);
    const position = geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < position.count; i++) {
      const a = Math.atan2(position.getZ(i), position.getX(i));
      const k = 1 + 0.05 * Math.sin(4 * a + seed) + 0.035 * Math.sin(9 * a + seed * 2.3);
      position.setX(i, position.getX(i) * k);
      position.setZ(i, position.getZ(i) * k);
    }
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: colour, roughness }));
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };
  const cheese = layer(0.86, 0.085, 0xf4d67c, 0.42, 1.2);
  const beansLayer = layer(0.82, 0.09, 0x74301f, 0.7, 4.4);
  spinner.add(top, cheese, beansLayer, bottom);

  // Cheese that has run out at the seam. There is more of it the longer the pupusa cooks.
  const SEAM = 1.62;
  const ooze = new THREE.Group();
  {
    const melted = new THREE.MeshPhysicalMaterial({ color: 0xf8ecc0, roughness: 0.34, clearcoat: 0.35, clearcoatRoughness: 0.4 });
    const drop = new THREE.SphereGeometry(1, 24, 16);
    // Each: how far out, how far down, how far along the rim; then its size out, up and along.
    for (const [out, down, along, sx, sy, sz] of [
      [0, 0, 0, 0.2, 0.085, 0.42],
      [0.15, -0.06, 0.1, 0.12, 0.06, 0.2],
      [0.08, -0.04, -0.2, 0.1, 0.055, 0.15],
    ]) {
      const blob = new THREE.Mesh(drop, melted);
      blob.position.set(out, down, along);
      blob.scale.set(sx, sy, sz);
      blob.castShadow = true;
      ooze.add(blob);
    }
    const reach = 0.93 * wobble(SEAM);
    ooze.position.set(Math.cos(SEAM) * reach, -0.01, Math.sin(SEAM) * reach);
    ooze.rotation.y = -SEAM;
  }
  spinner.add(ooze);
  /** Where each layer sits when the pupusa is fully open: top, cheese, beans, bottom. */
  const APART = [1.08, 0.38, -0.34, -1.08];

  // A pupusa in one piece: the second one on the dish, and the wheel of sixteen.
  const whole = knead(new THREE.LatheGeometry([...halfProfile(-1), ...halfProfile(1).reverse()], 72));

  // ── The table: dark wood, and on it a clay dish with a second pupusa, curtido and salsa. ──
  const table = new THREE.Group();
  scene.add(table);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.62 }));
  board.rotation.x = -Math.PI / 2;
  board.receiveShadow = true;
  table.add(board);

  const clay = new THREE.MeshStandardMaterial({ color: 0xb8623c, roughness: 0.84, side: THREE.DoubleSide });
  const stone = new THREE.MeshStandardMaterial({ color: 0x5c5957, roughness: 0.78, side: THREE.DoubleSide });
  const turned = (points: number[][], segments = 96) =>
    new THREE.LatheGeometry(
      points.map(([x, y]) => new THREE.Vector2(x, y)),
      segments,
    );
  const settle = (mesh: THREE.Mesh) => {
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };

  // The dish. The pupusa that gets picked up (at 0, 0) lies on its near left.
  const dish = settle(
    new THREE.Mesh(
      turned([
        [0.0001, 0.05],
        [2.45, 0.05],
        [2.62, 0.1],
        [2.86, 0.29],
        [2.94, 0.35],
        [3.0, 0.33],
        [3.0, 0.26],
        [2.72, 0.03],
        [2.3, 0],
        [0.0001, 0],
      ]),
      clay,
    ),
  );
  dish.position.set(1.35, 0.012, 0.3);
  table.add(dish);

  // The second pupusa: the first one rests its edge on it.
  const second = settle(new THREE.Mesh(whole, toasted));
  second.position.set(0.9, 0.25, 1.45);
  second.rotation.y = 2.2;
  table.add(second);

  /** A small thick-walled bowl. */
  const bowlShape = (radius: number, tall: number) =>
    turned(
      [
        [0.0001, 0.05],
        [radius * 0.5, 0.05],
        [radius * 0.84, tall * 0.5],
        [radius * 0.9, tall * 0.96],
        [radius * 0.96, tall],
        [radius * 1.04, tall * 0.97],
        [radius * 1.06, tall * 0.85],
        [radius * 0.98, tall * 0.45],
        [radius * 0.62, 0],
        [0.0001, 0],
      ],
      64,
    );

  // Curtido: a heap of shredded cabbage and carrot in a clay bowl.
  const curtido = new THREE.Group();
  curtido.add(settle(new THREE.Mesh(bowlShape(0.62, 0.44), clay)));
  {
    const random = seeded(12);
    const shreds = small ? 110 : 190;
    const heap = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.02, 0.032), new THREE.MeshStandardMaterial({ roughness: 0.6 }), shreds);
    const at = new THREE.Object3D();
    const colour = new THREE.Color();
    for (let i = 0; i < shreds; i++) {
      const a = random() * Math.PI * 2;
      const d = Math.sqrt(random()) * 0.36;
      at.position.set(Math.cos(a) * d, 0.3 + (1 - d / 0.36) * 0.17 * random() + random() * 0.05, Math.sin(a) * d);
      at.rotation.set((random() - 0.5) * 0.8, random() * Math.PI, (random() - 0.5) * 0.8);
      at.scale.set(0.55 + random() * 0.5, 1, 0.7 + random() * 0.8);
      at.updateMatrix();
      heap.setMatrixAt(i, at.matrix);
      const pick = random();
      heap.setColorAt(i, colour.set(pick < 0.24 ? 0xe8762c : pick < 0.31 ? 0x7f9a3a : pick < 0.7 ? 0xf5eed6 : 0xe9e6c0));
    }
    heap.castShadow = heap.receiveShadow = true;
    curtido.add(heap);
  }
  curtido.position.set(2.75, 0.065, -0.6);
  table.add(curtido);

  // Red salsa, in a small grey bowl.
  const salsa = new THREE.Group();
  const sauce = new THREE.Mesh(new THREE.CircleGeometry(0.4, 48), new THREE.MeshPhysicalMaterial({ map: salsaMap, roughness: 0.3, clearcoat: 0.5 }));
  sauce.rotation.x = -Math.PI / 2;
  sauce.position.y = 0.25;
  salsa.add(settle(new THREE.Mesh(bowlShape(0.48, 0.32), stone)), sauce);
  salsa.position.set(2.9, 0.065, 0.75);
  table.add(salsa);

  // ── The griddle. ──
  const iron = new THREE.MeshStandardMaterial({ color: 0x17110e, roughness: 0.55, metalness: 0.7, emissive: 0x7a1c06, emissiveIntensity: 0 });
  const comal = new THREE.Group();
  const plateIron = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.9, 0.09, 96), iron);
  plateIron.receiveShadow = true;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.05, 12, 96), iron);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.045;
  comal.add(plateIron, lip);
  scene.add(comal);

  // ── Steam off the griddle. ──
  const steam = new THREE.Group();
  const puffs = Array.from({ length: small ? 14 : 26 }, (_, i) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0, fog: false }));
    const random = seeded(100 + i);
    sprite.userData = { phase: random(), x: (random() - 0.5) * 1.5, z: (random() - 0.5) * 1.5, drift: random() * 6, pace: 0.24 + random() * 0.14 };
    steam.add(sprite);
    return sprite;
  });
  scene.add(steam);

  // ── The wheel of sixteen. ──
  const WHEEL = 6.6;
  const step = (Math.PI * 2) / COUNT;
  const ring = new THREE.Group();
  const wheel = new THREE.Group();
  ring.add(wheel);
  {
    const random = seeded(55);
    for (let i = 0; i < COUNT; i++) {
      const holder = new THREE.Group();
      holder.rotation.y = i * step;
      const one = new THREE.Mesh(whole, toasted);
      // Standing on edge, facing out from the middle of the wheel; each turned its own way.
      // (Rotations apply right to left: first the turn about its own axis, then standing it up.)
      one.position.z = WHEEL;
      one.rotation.set(Math.PI / 2, random() * Math.PI * 2, 0);
      holder.add(one);
      wheel.add(holder);
    }
  }
  scene.add(ring);

  // ── Red beans, for the end of the page. ──
  const beanCount = small ? 110 : 240;
  const beanShape = new THREE.SphereGeometry(0.15, 14, 10);
  beanShape.scale(1.5, 0.82, 0.95);
  const beans = new THREE.InstancedMesh(beanShape, new THREE.MeshPhysicalMaterial({ color: 0x6a1d15, roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.3 }), beanCount);
  const beanData = Array.from({ length: beanCount }, (_, i) => {
    const random = seeded(900 + i);
    return {
      x: (random() - 0.5) * 20,
      y: random() * 16,
      z: -10 + random() * 11.5,
      fall: 0.35 + random() * 0.75,
      turn: [random() * 2 - 1, random() * 2 - 1, random() * 2 - 1],
      phase: random() * 10,
      size: 0.7 + random() * 0.9,
    };
  });
  scene.add(beans);

  const state: StageState = {
    cam: { x: -0.9, y: 10.6, z: 2.6, tx: -0.9, ty: 0, tz: -0.5 },
    pupusa: { x: 0, y: 0.27, z: 0, rx: -0.13, rz: 0, spin: 0, scale: 1, explode: 0, done: 1 },
    table: 0,
    comal: 0,
    heat: 0,
    steam: 0,
    ring: 0,
    ringX: 0,
    turn: 0,
    finale: 0,
  };

  let fit = 1;
  let spun = 0.6;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const eye = new THREE.Vector3();
  const aim = new THREE.Vector3();
  const place = new THREE.Object3D();
  const probe = new THREE.Vector3();
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

  const resize = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    // On an upright screen the camera steps back, so what matters still fits across.
    fit = Math.max(1, 0.62 / camera.aspect);
  };
  resize();

  const render = (time: number, delta: number) => {
    const s = state;
    const dt = Math.min(delta, 50) / 1000;
    const end = s.finale;

    // Camera: where the timeline puts it (or square on for the finale), nudged by the pointer.
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    aim.set(lerp(s.cam.tx, 0, end), lerp(s.cam.ty, 0, end), lerp(s.cam.tz, 0, end));
    eye.set(lerp(s.cam.x, 0, end), lerp(s.cam.y, 0, end), lerp(s.cam.z, 10, end)).sub(aim).multiplyScalar(fit).add(aim);
    eye.x += pointer.x * 0.28 * fit;
    eye.y += pointer.y * 0.2 * fit;
    camera.position.copy(eye);
    camera.lookAt(aim);
    const reach = eye.distanceTo(aim);
    fog.near = reach + 3;
    fog.far = reach + 17;

    // The table drops away into the dark.
    table.visible = s.table < 0.999 && end < 0.5;
    table.position.y = -32 * s.table * s.table;

    // The pupusa.
    spun += s.pupusa.spin * dt;
    const size = s.pupusa.scale * (1 - end);
    pupusa.visible = size > 0.002;
    pupusa.position.set(s.pupusa.x, s.pupusa.y, s.pupusa.z);
    pupusa.rotation.set(s.pupusa.rx, 0, s.pupusa.rz);
    pupusa.scale.setScalar(Math.max(0.001, size));
    spinner.rotation.y = spun;
    const e = s.pupusa.explode;
    top.position.y = APART[0] * e;
    cheese.position.y = APART[1] * e;
    beansLayer.position.y = APART[2] * e;
    bottom.position.y = APART[3] * e;
    cheese.visible = beansLayer.visible = e > 0.01;
    ooze.scale.setScalar(Math.max(0.001, s.pupusa.done * (1 - Math.min(1, e * 8))));
    done.value = s.pupusa.done;

    // The griddle comes up from below, and glows.
    comal.visible = s.comal > 0.001 && end < 0.5;
    comal.position.set(s.pupusa.x, lerp(-16, -0.25, s.comal), s.pupusa.z);
    iron.emissiveIntensity = s.heat * 0.2;
    fire.intensity = s.heat * 7;
    fire.position.set(s.pupusa.x - 1.2, 2.4, s.pupusa.z + 2.6);

    steam.visible = s.steam > 0.01;
    if (steam.visible) {
      steam.position.set(s.pupusa.x, 0, s.pupusa.z);
      for (const sprite of puffs) {
        const d = sprite.userData;
        const t = (time * d.pace + d.phase) % 1;
        sprite.position.set(d.x + Math.sin(time * 0.9 + d.drift) * 0.25 * t, 0.2 + t * 2.4, d.z);
        sprite.scale.setScalar(0.5 + t * 1.5);
        sprite.material.opacity = s.steam * 0.2 * Math.sin(Math.PI * t);
      }
    }

    // The wheel.
    const there = s.ring * (1 - end);
    ring.visible = there > 0.002;
    ring.position.set(s.ringX, 0, -WHEEL);
    ring.rotation.x = 0.1;
    ring.scale.setScalar(Math.max(0.001, there));
    wheel.rotation.y = -s.turn;

    // The beans fall, slowly, and never run out.
    beans.visible = end > 0.002;
    if (beans.visible) {
      for (let i = 0; i < beanCount; i++) {
        const b = beanData[i];
        const y = 8 - ((b.y + time * b.fall) % 16);
        place.position.set(b.x + Math.sin(time * 0.4 + b.phase) * 0.3, y, b.z);
        place.rotation.set(time * b.turn[0] + b.phase, time * b.turn[1], time * b.turn[2]);
        place.scale.setScalar(b.size * end);
        place.updateMatrix();
        beans.setMatrixAt(i, place.matrix);
      }
      beans.instanceMatrix.needsUpdate = true;
    }

    rim.intensity = 1.5 + s.heat * 0.6;
    renderer.render(scene, camera);
  };

  return {
    state,
    step,
    render,
    resize,
    layerPoint: (index) => {
      const radius = index === 0 || index === 3 ? R : index === 1 ? 0.84 : 0.78;
      probe.set(-radius, APART[index] * state.pupusa.explode, 0);
      pupusa.updateWorldMatrix(true, false);
      probe.applyMatrix4(pupusa.matrixWorld).project(camera);
      return { x: (probe.x * 0.5 + 0.5) * canvas.clientWidth, y: (-probe.y * 0.5 + 0.5) * canvas.clientHeight };
    },
    setPointer: (x, y) => {
      pointer.tx = x;
      pointer.ty = y;
    },
    dispose: () => {
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        mesh.geometry?.dispose();
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(material) ? material : material ? [material] : []).forEach((m) => m.dispose());
      });
      [face, bump, wood, salsaMap, puff].forEach((texture) => texture.dispose());
      environment.dispose();
      pmrem.dispose();
      room.dispose();
      renderer.dispose();
    },
  };
}
