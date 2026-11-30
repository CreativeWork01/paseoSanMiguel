"use client";

import { useRef } from "react";
import { gsap, useGSAP, MQ, whenReady, reportHeroProgress } from "@/lib/gsap";
import { slowConnection } from "@/lib/sequence";
import { holdInWindow } from "@/lib/entrance";
import clip from "@/content/video.generated.json";
import { business } from "@/content/business";

/**
 * Moments of the video, in seconds: when the name leaves (the house is filling the street),
 * and the door (the camera is at its arch at 3.2 and through it at 3.7).
 *
 * The last caption belongs to the end of the film, wherever the film is cut (LENGTH in
 * scripts/encode-video.mjs): it starts a moment before the picture comes to rest and
 * settles just after, and the door's caption makes way for it.
 */
const NAME_OUT = 1.2;
const DOOR_IN = 2.45;
const COUNTER_IN = Math.min(5.2, clip.duration - 0.25);
const DOOR_OUT = Math.min(3.55, COUNTER_IN - 0.45);

/**
 * The opening: a film of the walk from across the street, through the door, to the
 * counter. It plays by itself, once, when the loading curtain opens. The section is one
 * screen tall. The three captions are tied to the video's own clock, so they arrive with
 * the door and the counter. At the end it holds on the counter, with the way on (and a
 * way to watch it again).
 *
 * The video and its poster are web copies made by scripts/encode-video.mjs: the whole
 * picture for wide screens (and a sharper one for very large ones), its middle strip for
 * upright ones. It stops while it is off
 * screen. With reduced motion nothing plays: the street, the name, and the page below.
 */
export function Hero() {
  const root = useRef<HTMLElement>(null);
  const film = useRef<HTMLVideoElement>(null);

  useGSAP(
    () => {
      const section = root.current;
      const video = film.current;
      if (!section || !video) return;

      const upright = window.innerWidth / window.innerHeight < 0.8;
      const still = window.matchMedia(MQ.reduced).matches;
      video.poster = `/video/${upright ? "hero-upright" : "hero"}-poster.webp?v=${clip.version}`;
      if (still) {
        reportHeroProgress(1);
        return;
      }

      // The curtain opens once the first picture of the film is in.
      const ready = () => reportHeroProgress(1);
      video.addEventListener("loadeddata", ready, { once: true });
      video.preload = slowConnection() ? "metadata" : "auto";
      // A screen with more pixels across than the ordinary film has is given the sharper one.
      const large = !upright && window.innerWidth * Math.min(window.devicePixelRatio || 1, 2) > 2200 && !slowConnection();
      video.src = `/video/${upright ? "hero-upright" : large ? "hero-large" : "hero"}.mp4?v=${clip.version}`;
      video.load();

      let cancelled = false;
      let started = false;
      let visible = true;

      // ── The captions: one timeline in seconds of the video, moved by the video's clock. ──
      const captions = gsap.timeline({ paused: true, defaults: { ease: "none" } });
      captions
        // 1 · The street: the name, then it lifts away as the camera starts to move.
        .to("[data-hero-a]", { autoAlpha: 0, yPercent: -8, filter: "blur(18px)", duration: 0.8 }, NAME_OUT)
        // 2 · The door.
        .fromTo(
          "[data-hero-b]",
          { autoAlpha: 0, scale: 1.08, filter: "blur(20px)" },
          { autoAlpha: 1, scale: 1, filter: "blur(0px)", duration: 0.63 },
          DOOR_IN,
        )
        .to("[data-hero-b]", { autoAlpha: 0, scale: 0.95, filter: "blur(20px)", duration: 0.63 }, DOOR_OUT)
        // 3 · The counter: the room dims a little so the words read.
        .fromTo("[data-hero-shade]", { opacity: 0 }, { opacity: 1, duration: 0.95 }, COUNTER_IN - 0.4)
        .fromTo(
          "[data-hero-c]",
          { autoAlpha: 0, scale: 1.08, filter: "blur(20px)" },
          { autoAlpha: 1, scale: 1, filter: "blur(0px)", duration: 0.8 },
          COUNTER_IN,
        );
      const bar = section.querySelector<HTMLElement>("[data-hero-bar]");

      /** Seconds since the film came to rest on its last picture. */
      let rested = 0;
      const tick = (_time: number, delta: number) => {
        if (!started) return;
        // The captions follow the video's clock, and go on a little after the film has
        // stopped: the last one finishes arriving over the still picture.
        rested = video.ended ? rested + delta / 1000 : 0;
        const at = video.currentTime + rested;
        // Past its last caption the timeline simply stays at its end.
        captions.time(Math.min(at, captions.duration()));
        if (bar) bar.style.transform = `scaleX(${Math.min(1, video.currentTime / (video.duration || clip.duration)).toFixed(4)})`;
        section.dataset.step = String(at < DOOR_IN - 0.15 ? 0 : at < COUNTER_IN - 0.3 ? 1 : 2);
      };
      gsap.ticker.add(tick);

      const play = () => {
        if (cancelled || !visible || video.ended) return;
        video.play().then(
          () => {
            started = true;
          },
          () => {
            // The browser would not start it by itself (data saver, low power): the opening
            // picture and the name stay, and the page goes on below.
          },
        );
      };

      // Off screen it waits; back on screen it goes on from where it was.
      const seen = new IntersectionObserver(
        (entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
          if (!visible) video.pause();
          else if (started) play();
        },
        { threshold: 0.15 },
      );
      seen.observe(section);

      const again = section.querySelector<HTMLButtonElement>("[data-hero-again]");
      const replay = () => {
        video.currentTime = 0;
        video.play().catch(() => {});
      };
      again?.addEventListener("click", replay);

      // Leaving: the room goes soft and drifts closer as the page moves on.
      gsap.to("[data-hero-picture]", {
        filter: "blur(18px)",
        scale: 1.1,
        ease: "none",
        scrollTrigger: { trigger: section, start: "top top", end: "bottom top", scrub: true },
      });

      // ── Once the curtain lifts: the name comes into focus, and the film starts. ──
      gsap.set("[data-hero-a]", { autoAlpha: 1 });
      // Behind the loading curtain the street is held small, so the whole house stands in
      // the curtain's window; it grows back to full size with the window (lib/entrance.ts).
      const release = document.documentElement.classList.contains("is-loading") ? holdInWindow(video) : () => {};
      const cancel = whenReady(() => {
        document.fonts.ready.then(() => {
          if (cancelled) return;
          gsap
            .timeline()
            .from("[data-hero-word]", { y: 70, autoAlpha: 0, filter: "blur(20px)", duration: 1.4, ease: "power3.out", stagger: 0.14, clearProps: "filter,transform" }, 0.15)
            .from("[data-hero-fade]", { autoAlpha: 0, y: 20, filter: "blur(12px)", duration: 1.1, stagger: 0.1, clearProps: "filter" }, 0.5)
            // The name is read first; then the walk begins.
            .add(play, 2.1);
        });
      });

      return () => {
        cancelled = true;
        cancel();
        release();
        seen.disconnect();
        gsap.ticker.remove(tick);
        video.removeEventListener("loadeddata", ready);
        again?.removeEventListener("click", replay);
        video.pause();
        delete section.dataset.step;
      };
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="top"
      data-step="0"
      data-air="none"
      aria-label={`${business.name}: a walk from the street to the counter`}
      className="relative h-lvh overflow-hidden bg-dusk bg-cover bg-center text-paper"
      style={{ backgroundImage: `url(${clip.placeholder})` }}
    >
      <div data-hero-picture className="absolute inset-0 will-change-[filter,transform]">
        <video ref={film} muted playsInline aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
      </div>

      {/* Shade: always a little at the top (header) and bottom (headline); more at the counter. */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ink/50 via-transparent to-ink/75" />
      <div data-hero-shade className="pointer-events-none absolute inset-0 bg-ink/55 opacity-0" />

      {/* Everything readable sits inside the small viewport, clear of the phone's toolbars. */}
      <div className="absolute inset-x-0 top-0 h-svh">
        {/* 1 · The street */}
        <div data-hero-a className="wrap absolute inset-x-0 bottom-0 pb-[clamp(2.75rem,8vh,5.5rem)]">
          <p data-hero-fade className="label mb-5 flex items-center gap-3">
            <span className="inline-block h-px w-10 bg-current" />
            Salvadoran kitchen · Los Angeles
          </p>
          {/* Two lines on a phone, one line from a tablet up. */}
          <h1 className="display text-[length:var(--text-display)]">
            <span data-hero-word className="block md:inline-block">
              Paseo
            </span>{" "}
            <span data-hero-word className="block whitespace-nowrap md:inline-block">
              San Miguel
            </span>
          </h1>
          <p data-hero-fade className="mt-[clamp(1.25rem,3vw,2.5rem)] max-w-[30rem] text-[length:var(--text-lede)] text-paper/90">
            Authentic Salvadoran cooking behind the brick arches on Martin Luther King Jr. Blvd. Open every day,
            9&nbsp;to&nbsp;9.
          </p>
        </div>

        {/* 2 · The door */}
        <div data-hero-b className="wrap invisible absolute inset-0 flex flex-col items-center justify-center text-center motion-reduce:hidden">
          {/* A soft shadow behind the words: the brick behind them is busy. */}
          <span className="pointer-events-none absolute left-1/2 top-1/2 h-[min(34rem,70%)] w-[min(72rem,120%)] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,rgb(18_26_51/0.62),transparent)]" />
          <p className="label relative mb-5">{business.address.street}</p>
          <p className="display relative text-[length:var(--text-title)]">
            The door <em>is open.</em>
          </p>
        </div>

        {/* 3 · The counter */}
        <div data-hero-c className="wrap invisible absolute inset-0 flex flex-col items-center justify-center text-center motion-reduce:hidden">
          <p className="label mb-5">
            {business.hours.days} · {business.hours.label}
          </p>
          <p className="display max-w-[14ch] text-[length:var(--text-title)]">
            Come on in. <em>Pupusas are on the griddle.</em>
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <a
              href="#menu"
              data-magnetic
              className="btn label rounded-full bg-paper px-7 py-4 text-ink [--btn-fill:var(--maiz)] [--btn-ink:var(--ink)]"
            >
              See the menu
            </a>
            <a
              href={business.directions}
              target="_blank"
              rel="noopener noreferrer"
              data-magnetic
              className="btn label rounded-full border border-paper/60 px-7 py-4 [--btn-fill:var(--paper)] [--btn-ink:var(--ink)]"
            >
              Get directions
            </a>
          </div>
          <button type="button" data-hero-again className="label link mt-8 cursor-pointer py-1 text-paper/80">
            Watch the walk again ↺
          </button>
        </div>

        {/* Where we are in the walk */}
        <ol
          aria-hidden="true"
          className="hero-steps label absolute right-[var(--gutter)] top-1/2 hidden -translate-y-1/2 space-y-3 text-right lg:block motion-reduce:hidden"
        >
          <li>01 · The street</li>
          <li>02 · The door</li>
          <li>03 · The counter</li>
        </ol>

        {/* How much of the film has played, and that the page goes on below. */}
        <div className="wrap absolute inset-x-0 bottom-[clamp(0.9rem,2.5vh,1.75rem)] flex items-center gap-5 motion-reduce:hidden">
          <span aria-hidden="true" className="block h-px flex-1 bg-paper/25">
            <span data-hero-bar className="block h-full origin-left bg-paper" style={{ transform: "scaleX(0)" }} />
          </span>
          <p className="label flex shrink-0 items-center gap-3">
            Scroll to continue
            <span className="relative block h-7 w-px overflow-hidden bg-paper/25">
              <span className="cue-line absolute inset-0 bg-paper" />
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
