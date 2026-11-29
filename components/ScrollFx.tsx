"use client";

import { gsap, ScrollTrigger, SplitText, useGSAP, MQ } from "@/lib/gsap";

/**
 * The scroll effects shared by every section, switched on with data attributes. Things do
 * not slide in here: they come into focus, like a lens finding them.
 *
 *   data-split            a heading whose lines come into focus one after another
 *   data-words            a paragraph whose words sharpen one by one as it is scrolled through
 *   data-reveal           comes into focus when it scrolls into view (data-delay="0.2" to stagger)
 *   data-focus            a picture that starts soft and a little large, then settles sharp
 *   data-parallax="12"    drifts by ±12% of its height while it crosses the screen
 *   data-count="16"       a number that counts up from zero when it scrolls into view
 *   data-recede           the end of a section stepping back as the next one arrives
 *   data-rise-dome        the arch on top of a section that rises over the one before (see Rise)
 *
 * Nothing here runs for visitors who prefer reduced motion: the page is simply all there.
 * The page uses CSS "sticky" instead of ScrollTrigger pins, so positions never shift and
 * the order these are created in does not matter.
 */
export function ScrollFx() {
  useGSAP(() => {
    const mm = gsap.matchMedia();

    mm.add(MQ.motion, () => {
      const all = <T extends Element>(selector: string) => gsap.utils.toArray<T>(selector);

      all<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, {
          y: 28,
          autoAlpha: 0,
          filter: "blur(14px)",
          duration: 1.3,
          delay: Number(el.dataset.delay ?? 0),
          clearProps: "filter",
          scrollTrigger: { trigger: el, start: "top 90%" },
        });
      });

      all<HTMLElement>("[data-focus]").forEach((el) => {
        gsap.from(el, {
          autoAlpha: 0,
          scale: 0.93,
          filter: "blur(26px)",
          duration: 1.8,
          ease: "power2.out",
          clearProps: "filter",
          scrollTrigger: { trigger: el, start: "top 85%" },
        });
      });

      all<HTMLElement>("[data-parallax]").forEach((el) => {
        const amount = Number(el.dataset.parallax) || 10;
        gsap.fromTo(
          el,
          { yPercent: -amount },
          {
            yPercent: amount,
            ease: "none",
            scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true },
          },
        );
      });

      // ── Vertical changes of section ──

      // The arch on top of a rising section (see Rise) is tall when the section first shows
      // at the bottom of the screen and flattens as it climbs.
      all<HTMLElement>("[data-rise-dome]").forEach((dome) => {
        gsap.fromTo(
          dome,
          { scaleY: 1 },
          {
            scaleY: 0,
            ease: "power1.in",
            scrollTrigger: { trigger: dome.closest("[data-rise]"), start: "top bottom", end: "top 22%", scrub: true },
          },
        );
      });

      // The section being left steps back as the next one arrives: a little smaller, a
      // little dimmer, out of focus. It starts once the end of the section is on screen.
      all<HTMLElement>("[data-recede]").forEach((el) => {
        gsap.to(el, {
          scale: 0.94,
          opacity: 0.35,
          filter: "blur(8px)",
          transformOrigin: "50% 100%",
          ease: "none",
          scrollTrigger: { trigger: el, start: "bottom 92%", end: "bottom 22%", scrub: true },
        });
      });

      // The footer is not scrolled to: it is already there, underneath, and the page lifts
      // off it (only where it is pinned to the bottom of the screen: see ".uncover").
      all<HTMLElement>(".uncover").forEach((footer) => {
        if (getComputedStyle(footer).position !== "sticky") return;
        const lifted = () => `bottom ${window.innerHeight - footer.offsetHeight}px`;
        gsap.fromTo(
          footer.querySelectorAll("[data-uncover]"),
          { y: -110, opacity: 0.25 },
          {
            y: 0,
            opacity: 1,
            ease: "none",
            stagger: 0.08,
            scrollTrigger: { trigger: "main", start: "bottom bottom", end: lifted, scrub: true, invalidateOnRefresh: true },
          },
        );
      });

      all<HTMLElement>("[data-count]").forEach((el) => {
        const end = Number(el.dataset.count);
        const decimals = (el.dataset.count?.split(".")[1] ?? "").length;
        const value = { n: 0 };
        gsap.to(value, {
          n: end,
          duration: 1.6,
          ease: "power2.out",
          onUpdate: () => {
            el.textContent = value.n.toFixed(decimals);
          },
          scrollTrigger: { trigger: el, start: "top 92%" },
        });
      });

      // Text is split only once the display font is in, so lines break where they will stay.
      let splits: SplitText[] = [];
      let cancelled = false;
      document.fonts.ready.then(() => {
        if (cancelled) return;

        splits = all<HTMLElement>("[data-split]").map((el) =>
          SplitText.create(el, {
            type: "lines",
            autoSplit: true,
            onSplit: (self) =>
              gsap.from(self.lines, {
                y: 44,
                autoAlpha: 0,
                filter: "blur(18px)",
                duration: 1.5,
                ease: "power3.out",
                stagger: 0.14,
                clearProps: "filter",
                scrollTrigger: { trigger: el, start: "top 88%" },
              }),
          }),
        );

        splits.push(
          ...all<HTMLElement>("[data-words]").map((el) =>
            SplitText.create(el, {
              type: "words",
              autoSplit: true,
              onSplit: (self) =>
                gsap.fromTo(
                  self.words,
                  { opacity: 0.1, filter: "blur(7px)" },
                  {
                    opacity: 1,
                    filter: "blur(0px)",
                    ease: "none",
                    stagger: 0.1,
                    scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 55%", scrub: true },
                  },
                ),
            }),
          ),
        );

        ScrollTrigger.refresh();
      });

      return () => {
        cancelled = true;
        splits.forEach((split) => split.revert());
      };
    });
  });

  return null;
}
