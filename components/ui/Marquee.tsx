"use client";

import { useRef } from "react";
import { gsap, useGSAP, MQ } from "@/lib/gsap";

/**
 * A line of words that never stops drifting, and that the scroll pushes along: it speeds
 * up with the page, leans into the movement, and turns round when the visitor scrolls back
 * up. `direction` is which way it drifts when left alone (1 = to the left). Still for
 * reduced motion. The phrase is read once by screen readers; the moving copies are decorative.
 */
export function Marquee({
  items,
  className = "",
  speed = 70,
  direction = 1,
}: {
  items: readonly string[];
  className?: string;
  /** Pixels per second when the page is not being scrolled. */
  speed?: number;
  direction?: 1 | -1;
}) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const el = track.current!;
        let x = 0;
        let lastScroll = window.scrollY;
        /** Smoothed scroll speed, pixels per second. */
        let push = 0;
        /** Which way the line is heading; the last scroll decides. */
        let heading = 1;
        let visible = false;

        const observer = new IntersectionObserver((entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
          lastScroll = window.scrollY;
        });
        observer.observe(root.current!);

        const tick = (_time: number, delta: number) => {
          if (!visible) return;
          const dt = Math.min(delta, 64) / 1000;
          const scroll = window.scrollY;
          const velocity = dt ? (scroll - lastScroll) / dt : 0;
          lastScroll = scroll;
          push += (velocity - push) * 0.12;
          if (Math.abs(push) > 30) heading = push > 0 ? 1 : -1;

          const half = el.scrollWidth / 2;
          if (!half) return;
          x -= direction * (heading * speed + push * 0.55) * dt;
          x = gsap.utils.wrap(-half, 0, x);
          const lean = gsap.utils.clamp(-9, 9, push * -0.004 * direction);
          el.style.transform = `translate3d(${x.toFixed(2)}px,0,0) skewX(${lean.toFixed(2)}deg)`;
        };
        gsap.ticker.add(tick);

        return () => {
          gsap.ticker.remove(tick);
          observer.disconnect();
          el.style.transform = "";
        };
      });
    },
    { scope: root },
  );

  const row = (
    <div className="flex shrink-0 items-center">
      {items.map((item, index) => (
        <span key={item} className="flex items-center whitespace-nowrap">
          <span className={`px-[0.45em] ${index % 2 ? "italic" : ""}`}>{item}</span>
          <span className="inline-block h-[0.14em] w-[0.14em] rounded-full bg-current opacity-60 [-webkit-text-stroke:0]" />
        </span>
      ))}
    </div>
  );

  return (
    <div ref={root} className={`overflow-hidden ${className}`}>
      <p className="sr-only">{items.join(", ")}</p>
      <div ref={track} aria-hidden="true" className="marquee-track flex w-max">
        {row}
        {row}
      </div>
    </div>
  );
}
