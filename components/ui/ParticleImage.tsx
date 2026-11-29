"use client";

import { useRef } from "react";
import { gsap, useGSAP, MQ } from "@/lib/gsap";
import { createTiles } from "@/lib/tiles";

/**
 * A photo that forms out of the air. As it is scrolled into view, tens of thousands of
 * small tiles, each one a pixel of the photo, fly in from beyond the edges of the screen,
 * take on their own colour and settle into the picture, which is then swapped for the
 * real, sharp one. Scrolling back up takes it apart again.
 *
 * It goes next to an arch that holds the photo (see ArchImage with `particles`). It reads
 * the photo from the <img> already on the page, so nothing is downloaded twice, and it
 * follows the arch across the screen and the photo's drift inside it.
 *
 * The tiles are drawn on a canvas of their own that covers the whole screen (see
 * lib/tiles.ts): they come from outside it, so there is never an edge to see them cross.
 * Without WebGL, or with reduced motion, the photo is simply there.
 */
export function ParticleImage() {
  const marker = useRef<HTMLSpanElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MQ.motion, () => {
      const root = marker.current?.parentElement;
      const arch = root?.querySelector<HTMLElement>("[data-particle-arch]");
      const img = root?.querySelector<HTMLImageElement>("img");
      const drift = img?.parentElement;
      if (!root || !arch || !img || !drift) return;

      // The canvas belongs to the screen, not to the photo: it is put straight on the body,
      // clear of anything that moves or turns the photo.
      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:35;pointer-events:none;";
      document.body.appendChild(canvas);
      const tiles = createTiles(canvas);
      if (!tiles) {
        canvas.remove();
        return;
      }

      const state = { progress: 0 };
      let formed = false;
      let visible = false;
      let blank = true;
      let cancelled = false;

      // The photo stays hidden until the tiles have made it.
      gsap.set(img, { autoAlpha: 0 });

      const lay = () => {
        const focus = getComputedStyle(img)
          .objectPosition.split(" ")
          .map((value) => parseFloat(value) / 100);
        const ok = tiles.load(
          img,
          { width: drift.offsetWidth, height: drift.offsetHeight },
          [Number.isFinite(focus[0]) ? focus[0] : 0.5, Number.isFinite(focus[1]) ? focus[1] : 0.5],
          window.innerWidth < 700 ? 26000 : 60000,
        );
        // If the photo cannot be read, it is simply shown.
        if (!ok) gsap.set(img, { autoAlpha: 1 });
      };

      const draw = () => {
        // Where the photo and its arch are on the screen right now.
        const box = drift.getBoundingClientRect();
        const frame = arch.getBoundingClientRect();
        tiles.draw(state.progress, box.left, box.top, [frame.left, frame.top, frame.width, frame.height]);
        blank = false;
      };

      // Tiles in the air wander and the page moves under them, so the picture is redrawn
      // every frame while it is forming, and while it hands over to the real photo.
      const tick = () => {
        if (!tiles.ready) return;
        const showing = visible && state.progress > 0.001 && (!formed || Number(gsap.getProperty(canvas, "opacity")) > 0.01);
        if (showing) draw();
        else if (!blank) {
          tiles.clear();
          blank = true;
        }
      };
      gsap.ticker.add(tick);

      const swap = (done: boolean) => {
        if (done === formed) return;
        formed = done;
        gsap.to(img, { autoAlpha: done ? 1 : 0, duration: done ? 0.35 : 0.2, overwrite: true });
        gsap.to(canvas, { autoAlpha: done ? 0 : 1, duration: done ? 0.5 : 0.15, overwrite: true });
      };

      const forming = gsap.to(state, {
        progress: 1,
        ease: "none",
        scrollTrigger: { trigger: root, start: "top 98%", end: "top 24%", scrub: 0.9 },
        onUpdate: () => swap(tiles.ready && state.progress > 0.992),
      });
      const seen = new IntersectionObserver((entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
      });
      seen.observe(root);

      // Set up once the photo itself has arrived (it is lazy-loaded), and again if its size changes.
      const start = () => {
        if (cancelled) return;
        img.decode().then(lay, lay);
      };
      if (img.complete && img.naturalWidth) start();
      else img.addEventListener("load", start, { once: true });
      let resized = 0;
      const refit = () => {
        tiles.fit();
        window.clearTimeout(resized);
        resized = window.setTimeout(() => tiles.ready && lay(), 200);
      };
      window.addEventListener("resize", refit);

      return () => {
        cancelled = true;
        window.clearTimeout(resized);
        window.removeEventListener("resize", refit);
        seen.disconnect();
        img.removeEventListener("load", start);
        gsap.ticker.remove(tick);
        forming.scrollTrigger?.kill();
        forming.kill();
        // Only what was set here: the photo's own inline styles (it fills its box) must stay.
        gsap.set(img, { clearProps: "opacity,visibility" });
        tiles.destroy();
        canvas.remove();
      };
    });
  });

  return <span ref={marker} hidden />;
}
