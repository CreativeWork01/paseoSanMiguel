/**
 * A dark wall with one arched window in it, the shape of the building's windows and of the
 * mark in the header. The window is a real opening: whatever is behind the wall shows
 * through it.
 *
 *   open  0 → 1   the window opens from its sill upwards, and a fine line draws itself round it
 *   grow  1 → n   the window grows from its middle until the wall has left the screen
 *
 * Drawn as two SVG paths: the wall (the whole area with the window cut out of it) and the
 * line. Whoever owns it sets `state` and calls `draw`. Used by the loading curtain and by
 * the way into the dining room, so the two entrances are the same gesture.
 */

/** The window's height, in half-widths. */
const TALL = 2.6;

/** Where the loading curtain's window stands, and half its width, on a screen of this size. */
export const curtainWindow = (width: number, height: number) => ({
  x: width / 2,
  y: height * 0.43,
  half: Math.min(width * 0.2, height * 0.155),
});

export type ArchWindow = {
  state: { open: number; grow: number };
  draw: () => void;
  /** How much the window must grow before no wall is left on screen. */
  gone: () => number;
  /** Where the window's sill is at rest, in pixels from the top. */
  sill: () => number;
  destroy: () => void;
};

export function createArchWindow(
  svg: SVGSVGElement,
  /** Must have fill-rule "evenodd". */
  wall: SVGPathElement,
  /** Must have pathLength 1 and a dash array of 1. */
  line: SVGPathElement | null,
  /** Where the middle of the window is and half its width, given the size of the wall. */
  place: (width: number, height: number) => { x: number; y: number; half: number },
  onResize?: () => void,
): ArchWindow {
  const state = { open: 0, grow: 1 };
  let W = 0;
  let H = 0;
  let cx = 0;
  let cy = 0;
  let r0 = 1;

  const measure = () => {
    W = svg.clientWidth;
    H = svg.clientHeight;
    const spot = place(W, H);
    cx = spot.x;
    cy = spot.y;
    r0 = Math.max(1, spot.half);
    // The line sits a little outside the window and is open at the sill, like the mark.
    const gap = Math.max(7, r0 * 0.09);
    const bottom = cy + (r0 * TALL) / 2;
    const spring = bottom - r0 * TALL + r0;
    line?.setAttribute("d", `M${cx - r0 - gap} ${bottom}V${spring}A${r0 + gap} ${r0 + gap} 0 0 1 ${cx + r0 + gap} ${spring}V${bottom}`);
  };

  /** The outline of the window as it is now. */
  const opening = () => {
    if (state.open <= 0.001) return "";
    const r = r0 * state.grow;
    const tall = r * TALL;
    const bottom = cy + tall / 2;
    const spring = bottom - tall + r;
    const top = bottom - tall * Math.min(1, state.open);
    if (top >= spring) return `M${cx - r} ${bottom}V${top}H${cx + r}V${bottom}Z`;
    const dx = Math.sqrt(Math.max(0, r * r - (top - spring) ** 2));
    return `M${cx - r} ${bottom}V${spring}A${r} ${r} 0 0 1 ${cx - dx} ${top}H${cx + dx}A${r} ${r} 0 0 1 ${cx + r} ${spring}V${bottom}Z`;
  };

  const draw = () => {
    wall.setAttribute("d", `M0 0H${W}V${H}H0Z${opening()}`);
    if (line) line.style.strokeDashoffset = String(1 - Math.min(1, state.open));
  };

  measure();
  draw();
  const observer = new ResizeObserver(() => {
    measure();
    draw();
    onResize?.();
  });
  observer.observe(svg);

  return {
    state,
    draw,
    gone: () =>
      // Wide enough for both sides, and tall enough that the straight part of the window
      // (not its rounded top) is what reaches the top and bottom edges.
      Math.max(Math.max(cx, W - cx) / r0, cy / ((TALL / 2 - 1) * r0), (H - cy) / ((TALL / 2) * r0)) * 1.06,
    sill: () => cy + (r0 * TALL) / 2,
    destroy: () => observer.disconnect(),
  };
}
