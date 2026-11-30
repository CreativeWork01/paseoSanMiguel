import type { ReactNode } from "react";

/**
 * A vertical change of section: the section inside rises over the one before it with an
 * arched top, the shape of the building's windows, edged like brickwork. The arch is tall
 * when it first appears at the bottom of the screen and flattens as it climbs, so by the
 * time the section fills the screen its edge is straight (see ScrollFx, "data-rise-dome").
 *
 * `overlap` (wide screens with motion only) pulls the section up over the tail of the one
 * before, which stays put while it is covered: see House.tsx, which leaves room for it.
 */
export function Rise({
  color,
  rim = "var(--maiz)",
  overlap = false,
  children,
}: {
  /** The colour the section starts with. */
  color: string;
  /** The thin outer arch. */
  rim?: string;
  overlap?: boolean;
  children: ReactNode;
}) {
  return (
    <div data-rise className={`relative z-10 ${overlap ? "lg:motion-safe:[.js_&]:-mt-[90vh]" : ""}`}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-[calc(100%-1px)] h-[clamp(4.5rem,15vw,17rem)] overflow-hidden motion-reduce:hidden"
      >
        <div data-rise-dome className="absolute inset-0 origin-bottom will-change-transform">
          <div className="absolute -inset-x-[14%] top-0 h-[200%] rounded-[50%]" style={{ background: rim }} />
          <div className="absolute -inset-x-[14%] top-[clamp(0.5rem,1.3vw,1.4rem)] h-[200%] rounded-[50%]" style={{ background: color }} />
        </div>
      </div>
      {children}
    </div>
  );
}
