"use client";

import { useEffect, useRef, useState } from "react";
import { business, nav } from "@/content/business";
import { ArchMark } from "@/components/ui/ArchMark";
import { MQ } from "@/lib/gsap";

/**
 * Fixed header. Over the hero's film it is a bar of smoked blue glass with light text; once
 * the film has been left it becomes a paper bar. From then on it slides away when
 * scrolling down and comes back when scrolling up.
 *
 * One exception, on upright screens: while the dishes are being put together
 * (components/sections/Dishes.tsx) it stays. The plate sits in the upper part of the screen
 * there with nothing above it, and that part of the page is long: the way to the menu
 * should not be a scroll back up away.
 */
export function Header() {
  const [solid, setSolid] = useState(false);
  const [hidden, setHidden] = useState(false);
  const last = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const hero = document.getElementById("top");
      // The bar turns to paper as the bottom edge of the film reaches it.
      const pastHero = y > (hero ? hero.offsetHeight - 80 : 0);
      setSolid(pastHero);
      // The stage of the dishes is holding the screen (it is not there at all with reduced motion).
      const stage = document.querySelector("[data-dishes]")?.getBoundingClientRect();
      const atTable = Boolean(stage && stage.height && stage.top <= 0 && stage.bottom >= window.innerHeight);
      const upright = !window.matchMedia(MQ.wide).matches;
      // Inside the hero the header stays put; after it, it follows the scroll direction.
      if (!pastHero || (atTable && upright)) setHidden(false);
      else if (y > last.current + 4) setHidden(true);
      else if (y < last.current - 4) setHidden(false);
      last.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[transform,background-color,color,border-color,opacity] duration-700 ease-[var(--ease-out)] ${
        solid
          ? "border-b border-ink/10 bg-paper/90 text-ink backdrop-blur-md"
          : // Over the video: a smoked-glass bar, so the links read against sky and brick alike.
            "border-b border-paper/15 bg-[rgb(16_26_64/0.42)] text-paper backdrop-blur-md"
      } ${hidden ? "-translate-y-full" : ""}`}
    >
      <div className="wrap flex h-[4.5rem] items-center justify-between gap-6">
        <a href="#top" className="flex items-center gap-3" aria-label={`${business.name}, back to top`}>
          <ArchMark className="h-6 w-auto" />
          <span className="whitespace-nowrap font-display text-[1.35rem] leading-none tracking-[-0.01em]">{business.name}</span>
        </a>

        <nav aria-label="Sections" className="hidden lg:block">
          <ul className="label flex gap-9">
            {nav.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="link py-2">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="label flex items-center gap-5">
          <a href="#menu" className="link py-2 lg:hidden">
            Menu
          </a>
          <a
            href={business.phone.href}
            data-magnetic
            className={`btn rounded-full border px-5 py-2.5 ${
              solid ? "border-ink/25" : "border-paper/50 [--btn-fill:var(--paper)] [--btn-ink:var(--ink)]"
            }`}
          >
            <span className="sm:hidden">Call</span>
            <span className="hidden sm:inline">{business.phone.display}</span>
          </a>
        </div>
      </div>
    </header>
  );
}
