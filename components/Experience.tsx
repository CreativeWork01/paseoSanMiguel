"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP, MQ } from "@/lib/gsap";
import type { Stage } from "@/lib/stage";

/**
 * Puts the 3D stage (lib/stage.ts) behind the page and ties it to the scroll.
 *
 * The canvas is fixed to the screen, under everything. Two parts of the page are see-through
 * and show it: the story after the hero (components/sections/Story.tsx) and the finale at the bottom
 * (components/sections/Finale.tsx). Between them it is covered, and not drawn.
 *
 * One timeline runs the whole story: it moves the numbers in the stage's `state` (camera,
 * pupusa, table, griddle, wheel) and brings the words of each chapter in and out, so
 * picture and text can never drift apart.
 *
 * three.js is only fetched here, in the browser, when this component mounts. With reduced
 * motion there is no stage at all: the story is a plain column of text.
 */
export function Experience({ count }: { count: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useGSAP(() => {
    const el = canvas.current;
    const story = document.querySelector<HTMLElement>("[data-story]");
    if (!el || !story || window.matchMedia(MQ.reduced).matches) return;

    let disposed = false;
    let stage: Stage | null = null;
    let undo = () => {};

    import("@/lib/stage")
      .then(({ createStage }) => createStage(el))
      .then((made) => {
        if (disposed) {
          made.dispose();
          return;
        }
        stage = made;
        const S = made.state;
        const finale = document.querySelector<HTMLElement>("[data-finale]");
        const triggers: ScrollTrigger[] = [];

        // ── Draw only while one of the two see-through parts of the page is on screen. ──
        let onStory = false;
        let onFinale = false;
        const tick = (time: number, delta: number) => {
          if (!onStory && !onFinale) return;
          made.render(time, delta);
          if (onStory) follow();
        };

        // ── The callouts of the opened pupusa follow the rims of its layers. ──
        const callouts = gsap.utils.toArray<HTMLElement>("[data-callout]");
        const follow = () => {
          if (S.pupusa.explode < 0.02) return;
          callouts.forEach((callout, index) => {
            const point = made.layerPoint(index);
            callout.style.transform = `translate3d(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px, 0)`;
          });
        };

        // ── The name that rolls past with the wheel. ──
        const names = document.querySelector<HTMLElement>("[data-fillings]");
        const notes = document.querySelector<HTMLElement>("[data-filling-notes]");
        const counter = document.querySelector<HTMLElement>("[data-filling-count]");
        let shownIndex = -1;
        const name = () => {
          const index = Math.min(count - 1, Math.max(0, Math.round(S.turn / made.step)));
          if (index === shownIndex) return;
          shownIndex = index;
          const shift = `translate3d(0, ${(-index * 100) / count}%, 0)`;
          if (names) names.style.transform = shift;
          if (notes) notes.style.transform = shift;
          if (counter) counter.textContent = String(index + 1).padStart(2, "0");
        };

        const mm = gsap.matchMedia();
        // Built again when the screen turns between wide and upright: things stand in different places.
        mm.add({ wide: "(min-aspect-ratio: 1/1)", upright: "(max-aspect-ratio: 1/1)" }, (context) => {
          const { wide } = context.conditions as { wide: boolean };

          // Where everything starts: the table, from above.
          Object.assign(S.cam, wide ? { x: -1.0, y: 12.3, z: 2.6, tx: -1.0, ty: 0, tz: -0.6 } : { x: 0, y: 10.6, z: 2.5, tx: 0, ty: 0, tz: -0.6 });
          Object.assign(S.pupusa, { x: 0, y: 0.27, z: 0, rx: -0.13, rz: 0, spin: 0, scale: 1, explode: 0, done: 1 });
          Object.assign(S, { table: 0, comal: 0, heat: 0, steam: 0, ring: 0, turn: 0, ringX: wide ? 2.5 : 0 });

          const chapter = (index: number) => `[data-chapter="${index}"]`;
          const timeline = gsap.timeline({
            defaults: { ease: "power2.inOut" },
            scrollTrigger: { trigger: story, start: "top top", end: "bottom bottom", scrub: 0.9, onUpdate: name },
          });
          const enter = (index: number, at: number) =>
            timeline.fromTo(chapter(index), { autoAlpha: 0, y: 36 }, { autoAlpha: 1, y: 0, duration: 0.05, ease: "power2.out" }, at);
          const leave = (index: number, at: number) =>
            timeline.fromTo(chapter(index), { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -36, duration: 0.04, ease: "power1.in", immediateRender: false }, at);

          timeline
            // 0 → 1 · The table falls away; the pupusa comes up into the light and turns.
            .to(chapter(0), { autoAlpha: 0, y: -40, duration: 0.05, ease: "power1.in" }, 0.05)
            .to(S.cam, { x: 0, y: 0.9, z: 9.2, tx: 0, ty: 0.15, tz: 0, duration: 0.17 }, 0.07)
            .to(S, { table: 1, duration: 0.15, ease: "power2.in" }, 0.07)
            .to(S.pupusa, { rx: 1.12, rz: -0.42, spin: 0.55, duration: 0.17 }, 0.07);
          enter(1, 0.17);
          leave(1, 0.29);

          timeline
            // 1 → 2 · It moves aside, turns raw again and opens.
            .to(S.pupusa, { x: wide ? 2.05 : 0.75, y: wide ? 0.15 : -0.55, rx: 0.42, rz: 0, spin: 0.22, done: 0, duration: 0.11 }, 0.3)
            .to(S.pupusa, { explode: 1, duration: 0.09, ease: "power3.out" }, 0.34);
          enter(2, 0.39);
          leave(2, 0.52);

          timeline
            // 2 → 3 · It closes and lies down; the griddle comes up under it and it browns.
            .to(S.pupusa, { explode: 0, duration: 0.06, ease: "power2.in" }, 0.53)
            .to(S.pupusa, { x: wide ? 1.5 : 0, y: 0, rx: 0, spin: 0, duration: 0.1 }, 0.55)
            .to(S.cam, { x: wide ? 0.4 : 0, y: 5.6, z: 7.6, tx: wide ? 0.4 : 0, ty: wide ? 0 : -0.9, tz: 0, duration: 0.1 }, 0.55)
            .to(S, { comal: 1, duration: 0.09, ease: "power3.out" }, 0.56)
            .to(S, { heat: 1, steam: 1, duration: 0.05 }, 0.62)
            .to(S.pupusa, { done: 1, duration: 0.15, ease: "none" }, 0.63)
            .fromTo("[data-done-bar]", { scaleX: 0 }, { scaleX: 1, duration: 0.15, ease: "none" }, 0.63);
          enter(3, 0.62);
          leave(3, 0.775);

          timeline
            // 3 → 4 · The griddle drops; one becomes sixteen, on a wheel.
            .to(S, { heat: 0, steam: 0, duration: 0.04 }, 0.78)
            .to(S, { comal: 0, duration: 0.07, ease: "power2.in" }, 0.79)
            .to(S.pupusa, { scale: 0, rx: 1.4, y: 0.4, duration: 0.06, ease: "power2.in" }, 0.79)
            .to(S.cam, { x: 0, y: 1.1, z: 8.8, tx: 0, ty: wide ? 0.1 : -0.7, tz: 0, duration: 0.09 }, 0.79)
            .to(S, { ring: 1, duration: 0.08, ease: "power3.out" }, 0.82)
            .to(S, { turn: (count - 1) * made.step, duration: 0.125, ease: "none" }, 0.865);
          enter(4, 0.85);

          return () => {
            gsap.set(["[data-chapter]", "[data-done-bar]"], { clearProps: "all" });
            callouts.forEach((callout) => (callout.style.transform = ""));
          };
        });

        // The story is on screen from when the hero starts to lift off it until the next
        // section has covered it. (While the hero's own picture fills the screen, nothing is drawn here.)
        const showing = ScrollTrigger.create({
          trigger: story,
          start: "top bottom",
          end: "bottom top",
          onToggle: (self) => {
            onStory = self.isActive;
            el.style.visibility = onStory || onFinale ? "visible" : "hidden";
          },
        });
        triggers.push(showing);
        onStory = showing.isActive;
        el.style.visibility = onStory ? "visible" : "hidden";

        // ── The finale: nothing on stage but falling beans. ──
        if (finale) {
          triggers.push(
            ScrollTrigger.create({
              trigger: finale,
              start: "top bottom",
              end: "bottom bottom",
              onToggle: (self) => {
                onFinale = self.isActive || self.progress >= 1;
                el.style.visibility = onStory || onFinale ? "visible" : "hidden";
              },
              onUpdate: (self) => {
                S.finale = Math.min(1, self.progress * 2.2);
                onFinale = true;
              },
              onLeaveBack: () => {
                S.finale = 0;
                onFinale = false;
              },
            }),
          );
        }

        const move = (event: PointerEvent) => {
          if (event.pointerType !== "mouse") return;
          made.setPointer((event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2);
        };
        window.addEventListener("pointermove", move, { passive: true });
        window.addEventListener("resize", made.resize);
        gsap.ticker.add(tick);

        // Drawn once now, so the first frame is ready before it is needed.
        made.render(0, 16);
        ScrollTrigger.refresh();
        onStory = showing.isActive;

        undo = () => {
          gsap.ticker.remove(tick);
          window.removeEventListener("pointermove", move);
          window.removeEventListener("resize", made.resize);
          triggers.forEach((trigger) => trigger.kill());
          mm.revert();
        };
      })
      .catch(() => {
        // No WebGL, or the stage could not be built: the page goes on without it.
      });

    return () => {
      disposed = true;
      undo();
      stage?.dispose();
    };
  });

  return <canvas ref={canvas} aria-hidden="true" className="fixed inset-0 z-0 h-full w-full motion-reduce:hidden" />;
}
