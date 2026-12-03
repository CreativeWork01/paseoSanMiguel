"use client";

import { gsap, ScrollTrigger, SplitText, useGSAP, MQ } from "@/lib/gsap";

/**
 * The scroll effects shared by every section, switched on with data attributes. One kind
 * of movement throughout: things rise into place, straight, and come to rest.
 *
 *   data-split            a heading whose lines rise out of a mask, one after another
 *   data-reveal           rises into place when it scrolls into view (data-delay="0.2" to stagger)
 *   data-build="left"     the same, arriving from that side: left, right, up or down
 *   data-focus            a picture uncovered from the bottom up, like a blind, settling as it goes
 *   data-parallax="12"    drifts by ±12% of its height while it crosses the screen
 *   data-grow             a picture that is small when it appears and full size at mid-screen
 *   data-rule             a hairline along the top (class "rule") that draws itself from the left
 *   data-marquee          a line of words that drifts by itself and is hurried along by the scroll
 *   data-magnetic         a button that leans towards the pointer (mouse only)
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

      // How far down the page we are.
      gsap.to(".page-progress", {
        scaleX: 1,
        ease: "none",
        scrollTrigger: { start: 0, end: "max", scrub: 0.3 },
      });

      all<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, {
          y: 26,
          autoAlpha: 0,
          duration: 1.3,
          ease: "power3.out",
          delay: Number(el.dataset.delay ?? 0),
          clearProps: "transform",
          scrollTrigger: { trigger: el, start: "top 90%" },
        });
      });

      // A block arrives from one side and comes to rest. `data-build` says which side.
      const sides: Record<string, gsap.TweenVars> = {
        left: { x: -64 },
        right: { x: 64 },
        up: { y: 64 },
        down: { y: -48 },
      };
      all<HTMLElement>("[data-build]").forEach((el) => {
        // Hidden where it stands until its turn (not moved yet: a block waiting away from
        // its place would be measured there).
        gsap.set(el, { autoAlpha: 0 });
        ScrollTrigger.create({
          trigger: el,
          start: "top 92%",
          once: true,
          onEnter: () => {
            gsap.fromTo(
              el,
              { ...(sides[el.dataset.build ?? ""] ?? sides.up), autoAlpha: 0 },
              { x: 0, y: 0, autoAlpha: 1, duration: 1.5, ease: "expo.out", delay: Number(el.dataset.delay ?? 0), clearProps: "transform" },
            );
          },
        });
      });

      // A picture is uncovered from the bottom up while it settles back from too close.
      all<HTMLElement>("[data-focus]").forEach((el) => {
        const picture = el.querySelector("img");
        const timeline = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 86%" } });
        timeline.fromTo(
          el,
          { clipPath: "inset(100% 0% 0% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 1.6, ease: "power4.inOut", clearProps: "clipPath" },
          0,
        );
        if (picture) timeline.fromTo(picture, { scale: 1.35 }, { scale: 1, duration: 2.4, ease: "power3.out" }, 0);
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

      all<HTMLElement>("[data-grow]").forEach((el) => {
        gsap.fromTo(
          el,
          { scale: 0.84 },
          {
            scale: 1,
            ease: "none",
            transformOrigin: "50% 100%",
            scrollTrigger: { trigger: el, start: "top bottom", end: "center 55%", scrub: 0.5 },
          },
        );
      });

      all<HTMLElement>("[data-rule]").forEach((el) => {
        gsap.fromTo(
          el,
          { "--rule": 0 },
          {
            "--rule": 1,
            duration: 1.6,
            ease: "power3.inOut",
            delay: Number(el.dataset.delay ?? 0),
            scrollTrigger: { trigger: el, start: "top 92%" },
          },
        );
      });

      // ── A line of words that never stops. It drifts left at a walking pace; scrolling
      //    hurries it along, and scrolling back up turns it round. Its track holds the same
      //    words several times over, so it can be wound back by one copy without a seam. ──
      const marquees = all<HTMLElement>("[data-marquee]").map((el) => {
        const track = el.querySelector<HTMLElement>(".marquee");
        const copy = track?.firstElementChild as HTMLElement | null;
        if (!track || !copy) return () => {};
        const place = gsap.quickSetter(track, "x", "px");
        const watch = ScrollTrigger.create({ trigger: el, start: "top bottom", end: "bottom top" });
        let x = 0;
        let heading = -1;
        let extra = 0;
        const tick = (_time: number, delta: number) => {
          if (!watch.isActive) return;
          const width = copy.offsetWidth;
          if (!width) return;
          const velocity = watch.getVelocity();
          if (Math.abs(velocity) > 40) heading = velocity > 0 ? -1 : 1;
          // What the scroll adds dies away by itself.
          extra += (Math.min(1800, Math.abs(velocity)) * 0.5 - extra) * 0.08;
          x += heading * (56 + extra) * (Math.min(delta, 50) / 1000);
          x = ((x % width) - width) % width;
          place(x);
        };
        gsap.ticker.add(tick);
        return () => {
          gsap.ticker.remove(tick);
          watch.kill();
          gsap.set(track, { clearProps: "transform" });
        };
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
      // little dimmer. It starts once the end of the section is on screen.
      all<HTMLElement>("[data-recede]").forEach((el) => {
        gsap.to(el, {
          scale: 0.96,
          opacity: 0.4,
          transformOrigin: "50% 100%",
          ease: "none",
          scrollTrigger: { trigger: el, start: "bottom 92%", end: "bottom 22%", scrub: true },
        });
      });

      // Text is split only once the display font is in, so lines break where they will stay.
      let splits: SplitText[] = [];
      let cancelled = false;
      document.fonts.ready.then(() => {
        if (cancelled) return;

        // A heading is set line by line: each line rises out of its own mask (padded: see
        // ".line-mask" in globals.css) and the next follows a beat behind.
        splits = all<HTMLElement>("[data-split]").map((el) =>
          SplitText.create(el, {
            type: "lines",
            mask: "lines",
            linesClass: "line",
            autoSplit: true,
            onSplit: (self) =>
              gsap.from(self.lines, {
                yPercent: 118,
                duration: 1.5,
                ease: "expo.out",
                stagger: 0.11,
                scrollTrigger: { trigger: el, start: "top 88%" },
              }),
          }),
        );

        ScrollTrigger.refresh();
      });

      return () => {
        cancelled = true;
        marquees.forEach((stop) => stop());
        splits.forEach((split) => split.revert());
      };
    });

    // Buttons lean towards the pointer and spring back when it leaves.
    mm.add(`(hover: hover) and (pointer: fine) and ${MQ.motion}`, () => {
      const buttons = gsap.utils.toArray<HTMLElement>("[data-magnetic]");
      const off = buttons.map((el) => {
        const x = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3.out" });
        const y = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3.out" });
        const move = (event: PointerEvent) => {
          const box = el.getBoundingClientRect();
          x((event.clientX - box.left - box.width / 2) * 0.28);
          y((event.clientY - box.top - box.height / 2) * 0.4);
        };
        const leave = () => {
          gsap.to(el, { x: 0, y: 0, duration: 1, ease: "elastic.out(1, 0.45)", overwrite: true });
        };
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerleave", leave);
        return () => {
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerleave", leave);
        };
      });
      return () => {
        off.forEach((remove) => remove());
        if (buttons.length) gsap.set(buttons, { clearProps: "transform" });
      };
    });
  });

  return <div aria-hidden="true" className="page-progress" />;
}
