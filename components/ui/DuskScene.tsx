"use client";

import { useRef } from "react";
import { gsap, useGSAP, MQ } from "@/lib/gsap";

/** Same numbers on the server and in the browser (no Math.random): a tiny seeded generator. */
function scatter(count: number, seed: number) {
  let state = seed;
  const next = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
  return Array.from({ length: count }, () => [next(), next(), next()] as const);
}

/** The lights of the city at the foot of the volcano, and the first stars. */
const lights = scatter(64, 7).map(([a, b, c]) => ({
  x: Math.round(400 + a * 820),
  y: Math.round(664 + b * 30 + Math.abs(a - 0.5) * 22),
  r: Number((0.9 + c * 1.3).toFixed(2)),
}));
const stars = scatter(46, 23).map(([a, b, c]) => ({
  x: Math.round(a * 1600),
  y: Math.round(b * 300),
  r: Number((0.6 + c * 1.1).toFixed(2)),
}));

const VIEW = "0 0 1600 800";
/** Both drawings fill the frame and keep the horizon on its bottom edge, so they line up. */
const FIT = "xMidYMax slice";

/**
 * Chaparrastique at dusk, in layers. Scrolling through it is the evening passing: the sun
 * slides down behind the cone, the sky goes from afternoon blue and clay to night, the
 * stars and the lights of San Miguel come on. Each ridge moves at its own speed, the far
 * ones least, which is what gives it depth. The name of the country stands in the sky,
 * behind the volcano and in front of the sun.
 *
 * With reduced motion it is a still picture of the same evening.
 */
export function DuskScene() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const evening = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 0.6 },
        });

        evening
          // Depth: nearer layers travel further.
          .fromTo("[data-dusk=far]", { y: 26 }, { y: -12, duration: 1 }, 0)
          .fromTo("[data-dusk=volcano]", { y: 64 }, { y: -22, duration: 1 }, 0)
          .fromTo("[data-dusk=mist]", { x: -90, y: 70 }, { x: 110, y: -24, duration: 1 }, 0)
          .fromTo("[data-dusk=mid]", { y: 120 }, { y: -30, duration: 1 }, 0)
          .fromTo("[data-dusk=fore]", { y: 190 }, { y: 0, duration: 1 }, 0)
          .fromTo("[data-dusk=word]", { yPercent: 38 }, { yPercent: -22, duration: 1 }, 0)
          // The evening.
          .fromTo("[data-dusk=sun]", { y: -150 }, { y: 250, duration: 1 }, 0)
          .fromTo("[data-dusk=sun]", { opacity: 1 }, { opacity: 0.12, duration: 0.4 }, 0.5)
          .fromTo("[data-dusk=plume]", { x: -30, opacity: 0.35 }, { x: 90, opacity: 0.6, duration: 1 }, 0)
          .fromTo("[data-dusk=night]", { opacity: 0 }, { opacity: 0.86, duration: 0.5 }, 0.42)
          .fromTo("[data-dusk=shade]", { opacity: 0 }, { opacity: 0.42, duration: 0.5 }, 0.42)
          .fromTo("[data-dusk=stars]", { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.55)
          .fromTo("[data-dusk=lights] circle", { opacity: 0 }, { opacity: 1, duration: 0.05, stagger: { amount: 0.25, from: "random" } }, 0.5);
      });
    },
    { scope: root },
  );

  return (
    <div
      ref={root}
      data-dusk-scene
      role="img"
      aria-label="Illustration: the Chaparrastique volcano at dusk above the lights of San Miguel, with the words El Salvador in the sky."
      className="relative aspect-[4/5] w-full overflow-hidden sm:aspect-[16/10] lg:aspect-[2/1]"
    >
      {/* ── Sky, sun, far range ── */}
      <svg viewBox={VIEW} preserveAspectRatio={FIT} aria-hidden="true" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="dusk-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1e44a0" />
            <stop offset="0.34" stopColor="#30498c" />
            <stop offset="0.56" stopColor="#7c5b88" />
            <stop offset="0.72" stopColor="#cf7f5b" />
            <stop offset="0.86" stopColor="#f0b98a" />
            <stop offset="1" stopColor="#f7dcb4" />
          </linearGradient>
          <linearGradient id="dusk-night" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#080e28" stopOpacity="0" />
            <stop offset="0.34" stopColor="#080e28" stopOpacity="0.9" />
            <stop offset="1" stopColor="#080e28" />
          </linearGradient>
          <radialGradient id="dusk-halo">
            <stop offset="0" stopColor="#fff0cf" stopOpacity="0.95" />
            <stop offset="0.28" stopColor="#fbd9a4" stopOpacity="0.55" />
            <stop offset="1" stopColor="#f3b987" stopOpacity="0" />
          </radialGradient>
          <filter id="dusk-soft" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
          {/* The glow of the sun dies away towards the top edge: early in the evening it
              reaches higher than the frame, and would be cut off in a straight line against
              the plain blue of the text above. */}
          <linearGradient id="dusk-fade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="240">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.3" stopColor="#fff" stopOpacity="0.14" />
            <stop offset="0.65" stopColor="#fff" stopOpacity="0.66" />
            <stop offset="1" stopColor="#fff" stopOpacity="1" />
          </linearGradient>
          <mask id="dusk-top" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="800">
            <rect width="1600" height="800" fill="url(#dusk-fade)" />
          </mask>
        </defs>

        <rect width="1600" height="800" fill="url(#dusk-sky)" />
        {/* Night comes up from the horizon; the very top stays the blue of the text above it. */}
        <rect data-dusk="night" width="1600" height="800" fill="url(#dusk-night)" opacity="0" />

        <g data-dusk="stars" fill="#f4ecdf">
          {stars.map((star, index) => (
            <circle key={index} cx={star.x} cy={star.y} r={star.r} opacity={0.5 + (index % 5) * 0.1} />
          ))}
        </g>

        {/* (The fade stays where it is while the sun moves under it.) */}
        <g mask="url(#dusk-top)">
          <g data-dusk="sun">
            <circle cx="760" cy="470" r="420" fill="url(#dusk-halo)" />
            <circle cx="760" cy="470" r="92" fill="#fff3d6" filter="url(#dusk-soft)" />
          </g>
        </g>
      </svg>

      {/* ── The country's name, standing in the sky behind the volcano ── */}
      <p
        data-dusk="word"
        aria-hidden="true"
        className="display absolute inset-x-0 top-[11%] whitespace-nowrap text-center text-[23vw] leading-none text-paper/90 lg:text-[21vw]"
      >
        El Salvador
      </p>

      {/* ── Ridges, volcano, city ── */}
      <svg viewBox={VIEW} preserveAspectRatio={FIT} aria-hidden="true" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="dusk-cone" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#34478c" />
            <stop offset="0.5" stopColor="#23357a" />
            <stop offset="1" stopColor="#182761" />
          </linearGradient>
          {/* Light on the sunward face, fading out before the middle of the cone. */}
          <linearGradient id="dusk-lit" gradientUnits="userSpaceOnUse" x1="300" y1="0" x2="880" y2="0">
            <stop offset="0" stopColor="#8c9be0" stopOpacity="0.26" />
            <stop offset="0.7" stopColor="#8c9be0" stopOpacity="0.12" />
            <stop offset="1" stopColor="#8c9be0" stopOpacity="0" />
          </linearGradient>
          {/* Far ridges are pale and lose themselves in the haze at their feet. */}
          <linearGradient id="dusk-far" gradientUnits="userSpaceOnUse" x1="0" y1="490" x2="0" y2="700">
            <stop offset="0" stopColor="#5b5e9c" />
            <stop offset="1" stopColor="#c595a2" />
          </linearGradient>
          <filter id="dusk-blur-lg" x="-30%" y="-80%" width="160%" height="260%">
            <feGaussianBlur stdDeviation="22" />
          </filter>
          <filter id="dusk-blur-md" x="-30%" y="-60%" width="160%" height="220%">
            <feGaussianBlur stdDeviation="12" />
          </filter>
        </defs>

        <path
          data-dusk="far"
          fill="url(#dusk-far)"
          opacity="0.9"
          d="M0 604c44-30 86-74 150-70 58 4 84 52 142 50 70-2 104-66 178-64 60 2 92 44 150 48h360c70-6 104-58 176-56 66 2 96 52 160 48 74-4 110-70 184-64 40 4 70 24 100 44v420H0Z"
        />

        <g data-dusk="volcano">
          {/* Smoke from the crater, drifting with the evening wind */}
          <g data-dusk="plume" fill="#f8dcc2" filter="url(#dusk-blur-md)">
            <ellipse cx="900" cy="226" rx="40" ry="24" />
            <ellipse cx="958" cy="190" rx="66" ry="30" />
            <ellipse cx="1050" cy="160" rx="100" ry="34" />
            <ellipse cx="1180" cy="138" rx="140" ry="32" opacity="0.7" />
          </g>
          <path
            fill="url(#dusk-cone)"
            d="M150 742c230-36 400-128 520-260 74-82 118-164 158-212 14-17 22-22 36-22h44c14 0 22 5 36 22 40 50 82 126 152 206 122 138 286 232 524 268v178H150Z"
          />
          {/* The face turned to the sun is a shade lighter */}
          <path
            fill="url(#dusk-lit)"
            d="M864 248c-14 0-22 5-36 22-40 48-84 130-158 212-120 132-290 224-520 260h734Z"
          />
          {/* Gullies down the cone, catching the last light */}
          <g fill="none" stroke="#8d93cf" strokeWidth="1.6" strokeLinecap="round" opacity="0.32">
            <path d="M866 252c-10 96-56 204-140 330" />
            <path d="M884 250c-2 110-8 230-34 372" />
            <path d="M900 252c14 108 50 214 124 340" />
            <path d="M852 262c-34 78-96 160-196 256" />
            <path d="M914 262c40 86 106 172 214 262" />
          </g>
          <path fill="#f6c79c" opacity="0.5" d="M828 270c14-17 22-22 36-22h44c14 0 22 5 36 22-36-8-80-8-116 0Z" />
        </g>

        <ellipse data-dusk="mist" cx="800" cy="668" rx="760" ry="36" fill="#f6cfaa" opacity="0.42" filter="url(#dusk-blur-lg)" />

        <g data-dusk="mid">
          <path fill="#15234f" d="M0 700c150-44 286-50 432-22 124 24 214 44 344 30 150-16 236-60 388-56 160 4 284 44 436 60v300H0Z" />
          <g data-dusk="lights" fill="#ffd9a0">
            {lights.map((light, index) => (
              <circle key={index} cx={light.x} cy={light.y} r={light.r} />
            ))}
          </g>
        </g>

        <path
          data-dusk="fore"
          className="fill-night"
          d="M0 770c180-34 330-30 520-10 170 18 290 22 470 2 210-24 400-22 610 12v300H0Z"
        />
      </svg>

      {/* Night settles over the ridges; the bottom edge is already the next section's colour. */}
      <div
        data-dusk="shade"
        className="pointer-events-none absolute inset-0 opacity-0"
        style={{ background: "linear-gradient(to bottom, transparent 35%, var(--night))" }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[14%]"
        style={{ background: "linear-gradient(to bottom, transparent, var(--night))" }}
      />

      <p className="label wrap absolute inset-x-0 bottom-[7%] flex flex-wrap justify-between gap-x-8 gap-y-1 text-paper/80">
        <span>Volcán Chaparrastique · 2,130 m</span>
        <span>San Miguel · 13.48° N, 88.18° W</span>
      </p>
    </div>
  );
}
