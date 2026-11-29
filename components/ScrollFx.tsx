"use client";

import { gsap, ScrollTrigger, SplitText, useGSAP, MQ } from "@/lib/gsap";

/**
 * The scroll effects shared by every section, switched on with data attributes.
 *
 *   data-split            a heading whose words fly in from every side and lock together
 *   data-build="left"     a block fitted in place like a panel, swinging in from that side
 *   data-reveal           comes into focus when it scrolls into view (data-delay="0.2" to stagger)
 *   data-focus            a picture uncovered from the bottom up, like a blind, settling as it goes
 *   data-parallax="12"    drifts by ±12% of its height while it crosses the screen
 *   data-grow             a picture that is small when it appears and full size at mid-screen
 *   data-rule             a hairline along the top (class "rule") that draws itself from the left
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
          y: 28,
          autoAlpha: 0,
          filter: "blur(14px)",
          duration: 1.3,
          delay: Number(el.dataset.delay ?? 0),
          clearProps: "filter",
          scrollTrigger: { trigger: el, start: "top 90%" },
        });
      });

      // A block is set in place like a panel being fitted: it swings in from one side, from
      // further back, and lies flat. `data-build` says which side: left, right, up or down.
      const hinges: Record<string, gsap.TweenVars> = {
        left: { x: -160, rotationY: 46, transformOrigin: "0% 50%" },
        right: { x: 160, rotationY: -46, transformOrigin: "100% 50%" },
        up: { y: 130, rotationX: -50, transformOrigin: "50% 100%" },
        down: { y: -130, rotationX: 50, transformOrigin: "50% 0%" },
      };
      all<HTMLElement>("[data-build]").forEach((el) => {
        // Hidden where it stands until its turn (not moved yet: a block waiting far below
        // its place would be measured there, and neighbours in a row would start apart).
        gsap.set(el, { autoAlpha: 0 });
        ScrollTrigger.create({
          trigger: el,
          start: "top 94%",
          once: true,
          onEnter: () => {
            gsap.fromTo(
              el,
              { ...(hinges[el.dataset.build ?? ""] ?? hinges.up), z: -280, transformPerspective: 1000, autoAlpha: 0 },
              {
                x: 0,
                y: 0,
                z: 0,
                rotationX: 0,
                rotationY: 0,
                autoAlpha: 1,
                duration: 1.5,
                ease: "expo.out",
                delay: Number(el.dataset.delay ?? 0),
                clearProps: "transform",
              },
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
          { clipPath: "inset(0% 0% 0% 0%)", duration: 1.5, ease: "power4.inOut", clearProps: "clipPath" },
          0,
        );
        if (picture) timeline.fromTo(picture, { scale: 1.4 }, { scale: 1, duration: 2.2, ease: "power3.out" }, 0);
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
          { scale: 0.8 },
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

      // Text is split only once the display font is in, so lines break where they will stay.
      let splits: SplitText[] = [];
      let cancelled = false;
      document.fonts.ready.then(() => {
        if (cancelled) return;

        // A heading is put together in front of you: its words come from every side and from
        // different depths, turning as they fly, and lock into the line one after another.
        const spread = gsap.utils.random;
        splits = all<HTMLElement>("[data-split]").map((el) => {
          gsap.set(el, { perspective: 900 });
          return SplitText.create(el, {
            type: "words",
            autoSplit: true,
            onSplit: (self) =>
              gsap.from(self.words, {
                x: (index: number) => (index % 2 ? 1 : -1) * spread(120, 420),
                y: () => spread(-220, 220),
                z: () => spread(-700, 260),
                rotationX: () => spread(-90, 90),
                rotationY: () => spread(-110, 110),
                rotation: () => spread(-18, 18),
                autoAlpha: 0,
                duration: 1.6,
                ease: "expo.out",
                stagger: 0.075,
                scrollTrigger: { trigger: el, start: "top 86%" },
              }),
          });
        });

        ScrollTrigger.refresh();
      });

      return () => {
        cancelled = true;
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
