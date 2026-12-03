"use client";

import { useRef } from "react";
import { gsap, SplitText, useGSAP, MQ, READY_EVENT } from "@/lib/gsap";
import { slowConnection } from "@/lib/sequence";
import clip from "@/content/video.generated.json";
import { business } from "@/content/business";
import { OpenStatus } from "@/components/ui/OpenStatus";

/**
 * The end of the film, in seconds: how long before its last picture the room begins to
 * settle, and how long that takes.
 */
const SETTLE_BEFORE = 0.9;
const SETTLE_TAKES = 2.6;
/**
 * The film is cut while the camera is still walking in, so by itself it would stop dead.
 * From its last picture (up a little less than a frame before the film is over) the picture
 * itself is carried on at the camera's speed and braked: COAST is the time, in seconds, in
 * which that speed falls to about a third. It then goes on drifting closer, by DRIFT_BY of
 * its size over DRIFT seconds, so the last picture is never a frozen one.
 */
const LAST_PICTURE = 0.03;
const COAST = 0.26;
const DRIFT = 18;
const DRIFT_BY = 0.05;
/**
 * A hundredth of a degree, given to the picture while it grows. Nothing the eye can see; but
 * a browser sets a plainly enlarged layer down on whole pixels, so one that grows this
 * slowly trembles, and with the turn it is placed exactly.
 */
const TURN = 0.01;

/** The opening: the least time the name is given to be read, and the longest it waits for the film (seconds). */
const READ = 1.1;
const WAIT = 4.5;
/** Where the middle of the name stands while it is alone on the screen (a little above the middle reads as centred). */
const ALONE = 0.48;
/**
 * The edge the film rises under: an arch, like the building's windows. `up` is how far it
 * has climbed, in per cent of the screen (0: nothing shows; 110: the whole screen, corners
 * included). It is steep when it first appears and flattens as it climbs.
 */
const ARC = (up: number) => `ellipse(${(70 + up * 0.85).toFixed(2)}% ${up.toFixed(2)}% at 50% 100%)`;

/** A line of the name sits in a mask and its letters rise into it (padded, so tails and the lean of the italic are not cut). */
const MASK = "overflow-hidden px-[0.06em] pb-[0.2em] pt-[0.06em] -mx-[0.06em] -mb-[0.2em] -mt-[0.06em]";
/** The same for the small words of the opening. */
const SMALL_MASK = "block overflow-hidden py-[0.2em] -my-[0.2em]";

/**
 * The top of the page: the film of the walk from across the street, through the door, to
 * the counter, with the name of the house across the bottom of it.
 *
 * The opening. There is no loading screen in front of the page: the hero itself opens
 * dark, with nothing on it but the name, set letter by letter in the middle of the screen,
 * and a hairline along the bottom that fills (and a number that counts) while the film
 * arrives. Then the film rises from the bottom of the screen under an arched edge, settling
 * back from a little too close, while the name comes down through it to its seat; the
 * header and the rest of the words follow. (The dark start is drawn by CSS from the first
 * paint: see "The opening" in globals.css and the inline script in the layout. Visitors who
 * arrive at a link into the page, or prefer reduced motion, get the hero as it is.)
 *
 * The film plays once. A hairline under the name fills with the walk, and as it nears the
 * counter the focus is pulled from the room to the name: the picture goes soft and a little
 * darker, keeping its warmth, and the dark closes in from the edges ("The end of the film"
 * in globals.css). The film is cut with the camera still moving, so past its last picture
 * the page carries the movement on and brakes it: the camera comes to rest, then goes on
 * drifting closer, very slowly, so the picture never stands frozen. (For that slow drift to
 * be steady, the film sits in a box of its own shape and is turned by a hair: see `cover`
 * and TURN.) Off screen the film waits.
 *
 * The name is fitted to the screen: one line as wide as the page from a tablet up, two
 * lines on a phone. As the page moves on, the film drifts closer and dims, and the words
 * sink behind the edge of the sheet.
 *
 * The video and its poster are web copies made by scripts/encode-video.mjs: the whole
 * picture for wide screens (and a sharper one for very large ones), its middle strip for
 * upright ones. With reduced motion nothing plays: the street, the name, and the page below.
 */
export function Hero() {
  const root = useRef<HTMLElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const name = useRef<HTMLHeadingElement>(null);

  useGSAP(
    (_context, contextSafe) => {
      const section = root.current;
      const video = film.current;
      const title = name.current;
      if (!section || !video || !title || !contextSafe) return;
      const html = document.documentElement;
      /** For what starts later (the font is in, the film is in): it is undone with everything else. */
      const later = contextSafe as <T extends (...args: never[]) => unknown>(run: T) => T;
      const one = (selector: string) => section.querySelector<HTMLElement>(selector);

      // ── The name, as wide as the page allows. Measured at a known size, then scaled. ──
      const fit = () => {
        const room = title.parentElement;
        if (!room) return;
        const oneLine = window.matchMedia("(min-width: 48rem)").matches;
        title.style.fontSize = "100px";
        const natural = title.offsetWidth;
        if (!natural) return;
        const style = getComputedStyle(room);
        const available = room.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        // Never taller than the screen can spare: about a third of it for one line, a fifth each for two.
        const tallest = window.innerHeight * (oneLine ? 0.36 : 0.2);
        title.style.fontSize = `${Math.min((100 * available) / natural, tallest).toFixed(1)}px`;
      };
      fit();
      document.fonts.ready.then(fit);
      const watch = new ResizeObserver(fit);
      if (title.parentElement) watch.observe(title.parentElement);

      // ── The film ──
      const upright = window.innerWidth / window.innerHeight < 0.8;
      const still = window.matchMedia(MQ.reduced).matches;
      video.poster = `/video/${upright ? "hero-upright" : "hero"}-poster.webp?v=${clip.version}`;
      if (still) return () => watch.disconnect();

      /** True once the film has its first picture: the opening waits for it. */
      let filmIn = false;
      const arrived = () => {
        filmIn = true;
      };
      video.addEventListener("loadeddata", arrived, { once: true });
      video.preload = slowConnection() ? "metadata" : "auto";
      // A screen with more pixels across than the ordinary film has is given the sharper one.
      const large = !upright && window.innerWidth * Math.min(window.devicePixelRatio || 1, 2) > 2200 && !slowConnection();
      video.src = `/video/${upright ? "hero-upright" : large ? "hero-large" : "hero"}.mp4?v=${clip.version}`;
      video.load();

      // The film's box has the film's own shape, and is laid over the screen so as to cover
      // it. (A screen-shaped box with the film cropped inside it looks the same standing
      // still; but as the box grows, a browser rounds that crop to whole pixels, and the
      // picture trembles: see TURN.)
      const zoom = one("[data-hero-zoom]");
      const room = zoom?.parentElement;
      const BOX = ["left", "top", "right", "bottom", "width", "height"] as const;
      const cover = () => {
        if (!zoom || !room || !video.videoWidth) return;
        const shape = video.videoWidth / video.videoHeight;
        // (A pixel more than the screen measures, which is told in whole pixels.)
        const width = Math.max(room.offsetWidth + 1, (room.offsetHeight + 1) * shape);
        const height = width / shape;
        Object.assign(zoom.style, {
          right: "auto",
          bottom: "auto",
          left: `${((room.offsetWidth - width) / 2).toFixed(3)}px`,
          top: `${((room.offsetHeight - height) / 2).toFixed(3)}px`,
          width: `${width.toFixed(3)}px`,
          height: `${height.toFixed(3)}px`,
        });
      };
      video.addEventListener("loadedmetadata", cover);
      const framed = new ResizeObserver(cover);
      if (room) framed.observe(room);

      let cancelled = false;
      let started = false;
      let visible = true;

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

      // The film plays once. As it nears its end, the focus is pulled from the room to the name.
      const bar = one("[data-hero-bar]");
      let resting = false;
      const rest = later(() => {
        resting = true;
        section.setAttribute("data-resting", "");
        gsap.to(section, { "--rest": 1, duration: SETTLE_TAKES, ease: "power2.inOut" });
      });

      // The camera is still walking in when the film is cut. From the last picture on, the
      // picture itself goes on growing as fast as the camera was closing in, away from the
      // point it was heading for (both measured from the film by scripts/encode-video.mjs),
      // and is braked into a long, slow drift: the camera comes to rest instead of stopping dead.
      let coasting = false;
      const coast = later(() => {
        coasting = true;
        if (!zoom) return;
        // Its box is the film's own frame (see `cover`), so the point the camera was heading
        // for is as far across and down the box as it is across and down the film.
        const [x, y] = upright ? clip.closing.upright : clip.closing.wide;
        // How much the picture grows while the camera brakes, and in all.
        const glide = Math.min(0.45, Math.max(0, clip.closing.speed) * COAST);
        const grows = glide + DRIFT_BY;
        gsap.set(zoom, { transformOrigin: `${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`, rotation: TURN });
        gsap.to(zoom, {
          scale: 1 + grows,
          duration: DRIFT,
          overwrite: "auto",
          // The braking (the speed dies away) and the drift, as one movement.
          ease: (t: number) => (glide * (1 - Math.exp((-t * DRIFT) / COAST)) + DRIFT_BY * t * (2 - t)) / grows,
        });
      });

      const tick = () => {
        if (!started) return;
        const length = video.duration || clip.duration;
        if (bar) bar.style.transform = `scaleX(${Math.min(1, video.currentTime / length).toFixed(4)})`;
        if (!resting && (video.ended || video.currentTime >= length - SETTLE_BEFORE)) rest();
        if (!coasting && (video.ended || video.currentTime >= length - LAST_PICTURE)) coast();
      };
      gsap.ticker.add(tick);

      // Off screen it waits; back on screen it goes on from where it was.
      const seen = new IntersectionObserver(
        (entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
          if (!visible) video.pause();
          else if (started && !video.ended) play();
        },
        { threshold: 0.1 },
      );
      seen.observe(section);

      // ── Leaving: the film drifts closer and dims; the words sink behind the edge of the sheet. ──
      const leaving = { trigger: section, start: "top top", end: "bottom top", scrub: true };
      gsap.to("[data-hero-picture]", { scale: 1.12, yPercent: 4, ease: "none", scrollTrigger: leaving });
      gsap.to("[data-hero-veil]", { opacity: 0.6, ease: "none", scrollTrigger: leaving });
      gsap.to("[data-hero-copy]", { y: () => window.innerHeight * 0.3, ease: "none", scrollTrigger: { ...leaving, invalidateOnRefresh: true } });

      // ── Arriving ──
      let split: SplitText | null = null;
      /** The name is set letter by letter, then handed back as ordinary text with its own kerning. */
      const setName = (delay = 0) => {
        split = SplitText.create("[data-hero-line]", { type: "chars" });
        gsap.from(split.chars, {
          yPercent: 118,
          duration: 1.5,
          ease: "expo.out",
          stagger: 0.032,
          delay,
          onComplete: () => {
            split?.revert();
            split = null;
          },
        });
      };

      let opening: gsap.core.Timeline | null = null;
      let pace: (() => void) | null = null;
      let undo: (() => void) | null = null;
      let fallback = 0;

      if (!html.classList.contains("is-loading")) {
        // No opening (a link into the page): the film starts and the words come on over it.
        play();
        gsap.fromTo("[data-hero-zoom]", { scale: 1.24 }, { scale: 1, duration: 2.8, ease: "expo.out", clearProps: "transform" });
        document.fonts.ready.then(
          later(() => {
            if (cancelled) return;
            fit();
            setName(0.3);
            gsap.from("[data-hero-rule]", { scaleX: 0, duration: 1.8, ease: "expo.inOut", delay: 0.35 });
            gsap.from("[data-hero-kicker], [data-hero-fade]", { autoAlpha: 0, y: 22, duration: 1.2, ease: "power3.out", stagger: 0.09, delay: 0.8 });
          }),
        );
      } else {
        const stage = one("[data-hero-stage]");
        const loader = one("[data-hero-loader]");
        const count = one("[data-load-count]");
        const fill = one("[data-load-bar]");
        const kicker = one("[data-hero-kicker]");
        /** What stands alone in the middle of the screen at first, and comes down as the film rises. */
        const lifted = [kicker, title].filter((el): el is HTMLElement => Boolean(el));

        /** How much of the film is in, as shown (eased, so the number never jumps). */
        const shown = { value: 0 };
        const paint = () => {
          if (count) count.textContent = String(Math.round(shown.value * 100)).padStart(3, "0");
          if (fill) fill.style.transform = `scaleX(${shown.value.toFixed(4)})`;
        };
        paint();

        const begun = performance.now();
        /** When the name came on. */
        let nameIn = 0;
        let opened = false;

        // 1 · The name, alone. It waits for the display font, so it is never shown in a
        //     stand-in font and then redrawn in the real one.
        const bringIn = later(() => {
          if (cancelled || nameIn) return;
          nameIn = performance.now();
          fit();
          // Measured where it will sit in the end, then moved up from there.
          gsap.set(lifted, { y: 0 });
          const box = title.getBoundingClientRect();
          gsap.set(lifted, { y: window.innerHeight * ALONE - (box.top + box.height / 2) });
          lifted.forEach((el) => el.setAttribute("data-set", ""));
          setName();
          gsap.fromTo(kicker, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.4, ease: "power2.out", delay: 0.55 });
          gsap.fromTo(
            "[data-load-text]",
            { yPercent: 130, visibility: "visible" },
            { yPercent: 0, duration: 1.1, ease: "expo.out", stagger: 0.08, delay: 0.3 },
          );
          gsap.fromTo("[data-load-rule]", { scaleX: 0 }, { scaleX: 1, transformOrigin: "0% 50%", duration: 1.5, ease: "expo.out", delay: 0.2 });
        });
        document.fonts.ready.then(bringIn);
        fallback = window.setTimeout(bringIn, 2500);

        // 2 · The film rises. (Its edge is drawn from one number: see ARC.)
        const arc = { up: 0 };
        const drawArc = () => {
          if (stage) stage.style.clipPath = ARC(arc.up);
        };
        const open = later(() => {
          if (opened) return;
          opened = true;
          const done = () => {
            html.classList.remove("is-loading");
            window.dispatchEvent(new Event(READY_EVENT));
          };
          if (!html.classList.contains("is-loading")) {
            // The last resort in the layout has already shown the page: only tidy up.
            gsap.set(lifted, { clearProps: "transform" });
            play();
            done();
            return;
          }
          // The line of the opening stays through its own exit, whatever <html> says by then.
          if (loader) loader.style.display = "flex";
          drawArc();
          opening = gsap
            .timeline({
              onComplete: () => {
                if (loader) loader.style.display = "";
              },
            })
            .to(shown, { value: 1, duration: 0.45, ease: "power1.out", onUpdate: paint })
            .addLabel("rise", "+=0.18")
            // The small words leave through the top of their masks; the hairline is wound in.
            .to("[data-load-text]", { yPercent: -130, duration: 0.6, ease: "power3.in", stagger: 0.05 }, "rise-=0.32")
            .to("[data-load-rule]", { scaleX: 0, transformOrigin: "100% 50%", duration: 0.85, ease: "power3.inOut" }, "rise-=0.32")
            // The film starts, and rises under its arch from a little too close…
            .add(play, "rise")
            .to(
              arc,
              {
                up: 110,
                duration: 1.9,
                ease: "power3.inOut",
                onUpdate: drawArc,
                onComplete: () => {
                  if (stage) stage.style.clipPath = "";
                },
              },
              "rise",
            )
            .fromTo("[data-hero-zoom]", { scale: 1.3 }, { scale: 1, duration: 2.9, ease: "power3.out", clearProps: "transform" }, "rise")
            // It comes up in full light, so its edge is clear against the dark; the shade
            // that the words need settles over it as they arrive.
            .fromTo("[data-hero-shade]", { opacity: 0 }, { opacity: 1, duration: 1.5, ease: "power2.inOut", clearProps: "opacity" }, "rise+=0.6")
            // …while the name comes down through it to its seat.
            .to(lifted, { y: 0, duration: 1.8, ease: "expo.inOut", clearProps: "transform" }, "rise")
            // The page is the visitor's from here: the header comes on and the scroll is let go.
            .add(done, "rise+=1.05")
            .fromTo("[data-hero-rule]", { scaleX: 0 }, { scaleX: 1, duration: 1.6, ease: "expo.inOut" }, "rise+=1.05")
            .fromTo(
              "[data-hero-fade]",
              { autoAlpha: 0, y: 22 },
              { autoAlpha: 1, y: 0, duration: 1.2, ease: "power3.out", stagger: 0.09 },
              "rise+=1.2",
            );
        });

        // The number creeps while the film is on its way, and runs to the end once it is in.
        pace = () => {
          if (opened) return;
          const now = performance.now();
          const waited = (now - begun) / 1000;
          const target = filmIn ? 1 : Math.min(0.82, waited / WAIT);
          shown.value += (target - shown.value) * 0.055;
          paint();
          const read = nameIn > 0 && (now - nameIn) / 1000 > READ;
          if ((filmIn && shown.value > 0.95 && read) || waited > WAIT) open();
        };
        gsap.ticker.add(pace);
        undo = () => {
          lifted.forEach((el) => el.removeAttribute("data-set"));
          if (loader) loader.style.display = "";
          if (stage) stage.style.clipPath = "";
        };
      }

      return () => {
        cancelled = true;
        window.clearTimeout(fallback);
        if (pace) gsap.ticker.remove(pace);
        opening?.kill();
        undo?.();
        section.removeAttribute("data-resting");
        split?.revert();
        watch.disconnect();
        seen.disconnect();
        framed.disconnect();
        gsap.ticker.remove(tick);
        video.removeEventListener("loadedmetadata", cover);
        if (zoom) for (const side of BOX) zoom.style.removeProperty(side);
        video.removeEventListener("loadeddata", arrived);
        video.pause();
      };
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="top"
      aria-label={`${business.name}: the walk from the street to the counter`}
      className="relative h-lvh overflow-hidden bg-char text-paper"
    >
      {/* The film and its shade, as one layer: the opening uncovers them together. */}
      <div
        data-hero-stage
        className="hero-stage absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${clip.placeholder})` }}
      >
        <div data-hero-picture className="absolute inset-0 will-change-transform">
          <div data-hero-zoom className="absolute inset-0 will-change-transform">
            <video ref={film} muted playsInline aria-hidden="true" className="hero-film absolute inset-0 h-full w-full object-cover" />
          </div>
        </div>

        {/* The end of the film: the dark that closes in from the edges as the camera stops. */}
        <div aria-hidden="true" className="hero-rest pointer-events-none absolute inset-0" />

        {/* Shade: a little at the top for the header, more at the bottom for the name. */}
        <div
          data-hero-shade
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgb(24_17_14/0.55),rgb(24_17_14/0.12)_20%,rgb(24_17_14/0.12)_34%,rgb(24_17_14/0.62)_62%,rgb(24_17_14/0.92))]"
        />
        <div data-hero-veil className="pointer-events-none absolute inset-0 bg-char opacity-0" />
      </div>

      {/* Everything readable sits inside the small viewport, clear of the phone's toolbars. */}
      <div data-hero-copy className="absolute inset-x-0 top-0 h-svh will-change-transform">
        <div className="wrap absolute inset-x-0 bottom-0 grid gap-y-[clamp(1.1rem,3vh,2rem)] pb-[clamp(1rem,2.6vh,1.75rem)] md:grid-cols-2">
          <p data-hero-kicker className="label flex items-center gap-3 self-end md:col-start-1 md:row-start-1">
            <span className="inline-block h-px w-10 bg-current" />
            Salvadoran kitchen · Los Angeles
          </p>

          {/* Two lines on a phone, one line from a tablet up; sized by the script above. */}
          <h1
            ref={name}
            data-hero-title
            className="display w-max whitespace-nowrap text-[length:var(--text-display)] leading-[0.84] md:col-span-2 md:row-start-2"
          >
            <span className={`block md:inline-block ${MASK}`}>
              <span data-hero-line className="block">
                Paseo
              </span>
            </span>{" "}
            <span className={`block md:inline-block ${MASK}`}>
              <em data-hero-line className="block">
                San Miguel
              </em>
            </span>
          </h1>

          <div data-hero-fade className="max-w-[27rem] md:col-start-2 md:row-start-1 md:justify-self-end">
            <p className="text-[length:var(--text-lede)] text-paper/95 [text-shadow:0_1px_22px_rgb(24_17_14/0.6)]">
              Authentic Salvadoran cooking behind the brick arches on Martin Luther King Jr. Blvd. Open every day,
              9&nbsp;to&nbsp;9.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href="#menu"
                data-magnetic
                className="btn label rounded-full bg-paper px-6 py-3.5 text-ink [--btn-fill:var(--brick)] [--btn-ink:var(--paper)]"
              >
                See the menu
              </a>
              <a
                href={business.directions}
                target="_blank"
                rel="noopener noreferrer"
                data-magnetic
                className="btn label rounded-full border border-paper/55 px-6 py-3.5 [--btn-fill:var(--paper)] [--btn-ink:var(--ink)]"
              >
                Get directions
              </a>
            </div>
          </div>

          {/* How much of the walk has played, whether the house is open, and that the page goes on below. */}
          <div className="flex items-center gap-5 md:col-span-2 md:row-start-3">
            <div data-hero-fade className="flex shrink-0">
              <OpenStatus className="label" />
            </div>
            <span aria-hidden="true" data-hero-rule className="block h-px flex-1 origin-left bg-paper/25">
              <span data-hero-bar className="block h-full origin-left bg-paper motion-reduce:hidden" style={{ transform: "scaleX(0)" }} />
            </span>
            <p data-hero-fade className="label flex shrink-0 items-center gap-3">
              Scroll
              <span className="relative block h-6 w-px overflow-hidden bg-paper/25">
                <span className="cue-line absolute inset-0 bg-paper" />
              </span>
            </p>
          </div>
        </div>

        {/* The opening only: a line along the bottom that fills while the film is on its way. */}
        <div
          data-hero-loader
          aria-hidden="true"
          className="hero-loader wrap absolute inset-x-0 bottom-0 min-h-6 items-center gap-5 pb-[clamp(1rem,2.6vh,1.75rem)]"
        >
          <span className={`label shrink-0 ${SMALL_MASK}`}>
            <span data-load-text className="block">
              Setting your table
            </span>
          </span>
          <span data-load-rule className="block h-px flex-1 bg-paper/25" style={{ transform: "scaleX(0)" }}>
            <span data-load-bar className="block h-full origin-left bg-paper" style={{ transform: "scaleX(0)" }} />
          </span>
          <span className={`shrink-0 font-display text-[clamp(1.35rem,1.9vw,1.75rem)] leading-none tabular-nums ${SMALL_MASK}`}>
            <span data-load-text data-load-count className="block">
              000
            </span>
          </span>
        </div>
      </div>
    </section>
  );
}
