/**
 * How the hero's opening picture is seen through the loading curtain's arched window.
 *
 * The window is a hole in the curtain (see components/Curtain.tsx): whatever part of the
 * hero happens to be behind it would show, which at full size is a slice of tree and half
 * a sign. So while the curtain is down the picture is held small, with the building
 * standing whole in the window, as if seen from across the road.
 *
 * When the window grows, the picture grows with it, at the same rate, so the house keeps
 * its place in the window and no edge of the picture is ever uncovered; once the picture
 * is back at full size it stays, and the window goes on opening round it.
 */
import { gsap } from "@/lib/gsap";
import { curtainWindow } from "@/lib/archWindow";

/** Where the building stands in the opening frame, as fractions of the whole 16:9 frame. */
const BUILDING = { u: 0.48, v: 0.61 };
/** Upright screens are given the middle strip of the frame only (see scripts/encode-video.mjs): this much of its width. */
const STRIP = (0.62 * 9) / 16;

const followers = new Set<(grow: number) => void>();

/** The curtain says how far its window has grown (1 = at rest). */
export function reportWindowGrow(grow: number) {
  followers.forEach((follow) => follow(grow));
}

/**
 * Holds `picture` (an element that fills the screen and covers it with the opening frame)
 * small, with the building in the curtain's window, and lets it follow the window as it
 * grows. Returns a function that lets go of it at once.
 */
export function holdInWindow(picture: HTMLElement) {
  const W = picture.clientWidth || window.innerWidth;
  const H = picture.clientHeight || window.innerHeight;
  const upright = W / H < 0.8;

  // Where the building is on screen when the picture is at full size (it covers the screen).
  const aspect = upright ? (STRIP * 16) / 9 : 16 / 9;
  const u = upright ? (BUILDING.u - (0.5 - STRIP / 2)) / STRIP : BUILDING.u;
  const drawnW = Math.max(W, H * aspect);
  const drawnH = Math.max(H, W / aspect);
  const ax = Math.min(W * 0.85, Math.max(W * 0.15, (W - drawnW) / 2 + u * drawnW));
  const ay = (H - drawnH) / 2 + BUILDING.v * drawnH;

  // The building goes in the lower part of the window, with sky over the roof.
  const pane = curtainWindow(W, window.innerHeight);
  const dx = pane.x - ax;
  const dy = pane.y + pane.half * 0.5 - ay;
  // As small as it can be while the picture still fills the window to every edge.
  const small = Math.min(1, 1.06 * Math.max(pane.half / ax, pane.half / (W - ax), (1.8 * pane.half) / ay, (0.8 * pane.half) / (H - ay)));

  let held = true;
  const release = () => {
    if (!held) return;
    held = false;
    followers.delete(follow);
    window.clearTimeout(failsafe);
    gsap.set(picture, { clearProps: "transform,transformOrigin" });
  };
  function follow(grow: number) {
    // The picture's scale keeps step with the window's size until it is back to 1.
    const scale = small * grow;
    if (small >= 1 || scale >= 1) return release();
    const left = 1 - (grow - 1) / (1 / small - 1);
    gsap.set(picture, { transformOrigin: `${ax}px ${ay}px`, x: dx * left, y: dy * left, scale });
  }
  follow(1);
  followers.add(follow);
  // If the curtain never opens its window (it has its own last resort), the picture is not left small.
  const failsafe = window.setTimeout(release, 11000);
  return release;
}
