"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

/**
 * The air of the place: one canvas over the whole screen, in front of the page.
 *
 *  - Over the paper sections, corn-flour dust: pale clay specks that hang and drift.
 *  - Over the dark sections, embers off the griddle: small lights that rise and flicker.
 *  - Over the volcano at dusk, sparks thrown from the crater, which arc and fall.
 *
 * The specks are at different depths. Scrolling moves the near ones further than the far
 * ones, which is what makes the page feel like a room rather than a sheet; a fast scroll
 * leaves streaks; the pointer pushes them aside. Which kind is in the air follows the
 * section in the middle of the screen (`data-air` on a section: "dust", "embers" or "none").
 *
 * A mouse-and-motion extra: not drawn for reduced motion, and halved on small screens.
 */

type Speck = { x: number; y: number; z: number; size: number; seed: number; vx: number; vy: number };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; span: number; size: number };

const AIR = { none: 0, dust: 1, embers: 2 } as const;
type Air = keyof typeof AIR;

/** A soft round light, drawn once and stamped for every ember. */
function glowSprite(inner: string, outer: string) {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 64;
  const ctx = sprite.getContext("2d")!;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(0.22, outer);
  gradient.addColorStop(1, "rgb(255 90 20 / 0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return sprite;
}

export function Atmosphere() {
  const ref = useRef<HTMLCanvasElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const canvas = ref.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;

      const small = window.innerWidth < 700;
      const ratio = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.25);
      let width = 0;
      let height = 0;
      const resize = () => {
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      };
      resize();
      window.addEventListener("resize", resize);

      const ember = glowSprite("rgb(255 244 214 / 1)", "rgb(255 150 60 / 0.55)");
      const specks: Speck[] = Array.from({ length: small ? 46 : 110 }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        z: 0.25 + Math.random() * 0.75,
        size: 0.8 + Math.random() * 1.9,
        seed: i * 12.9898 + Math.random() * 100,
        vx: 0,
        vy: 0,
      }));
      const sparks: Spark[] = [];

      // ── Which air: the section under the middle of the screen decides. ──
      /** How much dust and how much ember is in the air (0–1 each); they cross-fade. */
      const mix = { dust: 0, embers: 0 };
      const setAir = (air: Air) => {
        gsap.to(mix, { dust: air === "dust" ? 1 : 0, embers: air === "embers" ? 1 : 0, duration: 1.4, ease: "power2.out", overwrite: true });
      };
      const zones = gsap.utils.toArray<HTMLElement>("[data-air]").map((el) =>
        ScrollTrigger.create({
          trigger: el,
          start: "top 55%",
          end: "bottom 55%",
          onToggle: (self) => {
            if (self.isActive) setAir((el.dataset.air as Air) in AIR ? (el.dataset.air as Air) : "none");
          },
        }),
      );

      // The footer lies under the page and is uncovered as the page ends: embers again there.
      zones.push(
        ScrollTrigger.create({
          trigger: "main",
          start: "bottom 55%",
          end: "max",
          onToggle: (self) => {
            if (self.isActive) setAir("embers");
          },
        }),
      );

      // ── The volcano: sparks leave the crater once the evening has begun. ──
      const crater = document.querySelector<SVGElement>("[data-crater]");
      const scene = crater?.closest<HTMLElement>("[data-dusk-scene]") ?? null;
      let evening = 0;
      const dusk = scene
        ? ScrollTrigger.create({
            trigger: scene,
            start: "top bottom",
            end: "bottom top",
            onUpdate: (self) => {
              evening = self.progress;
            },
          })
        : null;
      let owed = 0;

      const pointer = { x: -9999, y: -9999 };
      const move = (event: PointerEvent) => {
        pointer.x = event.clientX;
        pointer.y = event.clientY;
      };
      window.addEventListener("pointermove", move, { passive: true });

      let lastScroll = window.scrollY;
      const tick = (time: number, delta: number) => {
        const dt = Math.min(delta, 50) / 1000;
        const scroll = window.scrollY;
        const scrolled = scroll - lastScroll;
        lastScroll = scroll;

        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, width, height);
        const { dust, embers } = mix;

        if (dust > 0.01 || embers > 0.01) {
          // Embers rise; dust mostly hangs. Both wander on a slow wind.
          const rise = 6 * dust + 34 * embers;
          for (const s of specks) {
            const wind = Math.sin(time * 0.35 + s.seed) * 9 + Math.cos(time * 0.21 + s.y * 0.006 + s.seed) * 7;
            // The pointer pushes them away, more when they are near the eye.
            const dx = s.x - pointer.x;
            const dy = s.y - pointer.y;
            const near = dx * dx + dy * dy;
            if (near < 22500) {
              const push = (1 - near / 22500) * 900 * s.z;
              const reach = Math.sqrt(near) || 1;
              s.vx += (dx / reach) * push * dt;
              s.vy += (dy / reach) * push * dt;
            }
            s.vx *= 0.92;
            s.vy *= 0.92;
            s.x += (wind * s.z + s.vx) * dt;
            // Scrolling moves the near ones further: that is the depth.
            const shift = scrolled * s.z * 0.55;
            s.y += (-rise * s.z + s.vy) * dt - shift;
            if (s.y < -20) s.y += height + 40;
            else if (s.y > height + 20) s.y -= height + 40;
            if (s.x < -20) s.x += width + 40;
            else if (s.x > width + 20) s.x -= width + 40;

            // A fast scroll draws each one out into a streak.
            const streak = Math.min(60, Math.abs(shift) * 1.6);

            if (dust > 0.01) {
              ctx.globalCompositeOperation = "source-over";
              ctx.fillStyle = `rgb(150 72 40 / ${(0.3 * dust * s.z).toFixed(3)})`;
              const r = s.size * s.z;
              if (streak > 3) ctx.fillRect(s.x - r / 2, s.y - (shift < 0 ? streak : 0), r, streak);
              else {
                ctx.beginPath();
                ctx.arc(s.x, s.y, r, 0, 6.283);
                ctx.fill();
              }
            }
            if (embers > 0.01) {
              ctx.globalCompositeOperation = "lighter";
              const flicker = 0.55 + 0.45 * Math.sin(time * (2.2 + (s.seed % 3)) + s.seed);
              ctx.globalAlpha = embers * s.z * (0.35 + 0.65 * flicker);
              const r = s.size * s.z * 5.5;
              ctx.drawImage(ember, s.x - r, s.y - r - (shift < 0 ? streak : 0), r * 2, r * 2 + streak);
              ctx.globalAlpha = 1;
            }
          }
        }

        // The crater. It is found on the page each frame (the volcano drifts as it is scrolled).
        if (crater && evening > 0.3 && evening < 0.98) {
          const box = crater.getBoundingClientRect();
          if (box.top > -50 && box.top < height + 50) {
            owed += dt * (small ? 16 : 34) * Math.min(1, (evening - 0.3) / 0.25);
            while (owed >= 1 && sparks.length < 160) {
              owed -= 1;
              const up = 120 + Math.random() * 240;
              sparks.push({
                x: box.left + box.width / 2 + (Math.random() - 0.5) * 26,
                y: box.top,
                vx: (Math.random() - 0.4) * 110,
                vy: -up,
                life: 0,
                span: 1.4 + Math.random() * 2.2,
                size: 0.9 + Math.random() * 1.6,
              });
            }
          }
        }
        if (sparks.length) {
          ctx.globalCompositeOperation = "lighter";
          for (let i = sparks.length - 1; i >= 0; i--) {
            const s = sparks[i];
            s.life += dt;
            if (s.life > s.span) {
              sparks.splice(i, 1);
              continue;
            }
            s.vy += 150 * dt; // gravity
            s.vx += 14 * dt; // the evening wind
            s.x += s.vx * dt;
            s.y += s.vy * dt - scrolled; // they belong to the page, not to the screen
            const left = 1 - s.life / s.span;
            ctx.globalAlpha = Math.min(1, left * 1.6);
            const r = s.size * (3 + 4 * left);
            ctx.drawImage(ember, s.x - r, s.y - r, r * 2, r * 2);
          }
          ctx.globalAlpha = 1;
        }
        ctx.globalCompositeOperation = "source-over";
      };
      gsap.ticker.add(tick);

      return () => {
        gsap.ticker.remove(tick);
        zones.forEach((zone) => zone.kill());
        dusk?.kill();
        window.removeEventListener("resize", resize);
        window.removeEventListener("pointermove", move);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      };
    });
  });

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 h-full w-full motion-reduce:hidden" />;
}
