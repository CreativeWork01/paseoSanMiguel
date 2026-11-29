import { Atmosphere } from "@/components/Atmosphere";
import { Cursor } from "@/components/Cursor";
import { Curtain } from "@/components/Curtain";
import { Header } from "@/components/Header";
import { ScrollFx } from "@/components/ScrollFx";
import { SmoothScroll } from "@/components/SmoothScroll";
import { Melt } from "@/components/ui/Melt";
import { Rise } from "@/components/ui/Rise";
import { Menu } from "@/components/sections/Menu";
import { Inside } from "@/components/sections/Inside";
import { House } from "@/components/sections/House";
import { ElSalvador } from "@/components/sections/ElSalvador";
import { Hero } from "@/components/sections/Hero";
import { Visit } from "@/components/sections/Visit";
import { Experience } from "@/components/v2/Experience";
import { Finale } from "@/components/v2/Finale";
import { HeroFilm } from "@/components/v2/HeroFilm";
import { Story, fillings } from "@/components/v2/Story";

/**
 * Version two, the site as it is now: after the walk in from the street, it is told by
 * one pupusa in 3D.
 *
 * It opens with the video of the walk from the street to the counter. That hero comes two
 * ways: playing by itself (`film`: the home page), or played by the scroll (version one's
 * Hero, kept at /v2 to compare).
 *
 * A WebGL stage is fixed behind the page (Experience): the story after the hero and the
 * finale at the bottom are see-through and show it; the rest are the sections from version
 * one (menu, the walk through the dining room, the building, El Salvador, visit), restyled
 * by the ".v2" rules in globals.css: heavy capitals in place of the light serif, with the
 * serif kept for the words in italics.
 */
export function VersionTwo({ film = false }: { film?: boolean }) {
  return (
    <div className="v2 bg-[#1d120e]">
      <Curtain />
      <SmoothScroll />
      <Header darkUntil="pupusas" />
      <Experience count={fillings.length} />
      <main className="relative z-10 [overflow:clip]">
        {/* The walk in from the street. It is a sheet over the table: at its end it lifts
            off, and the 3D stage is already there underneath. */}
        <div className="relative z-20 rounded-b-[clamp(1.5rem,4vw,4rem)] shadow-[0_40px_90px_-20px_rgb(0_0_0/0.85)] [overflow:clip]">
          {film ? <HeroFilm /> : <Hero />}
        </div>
        <Story />
        <Rise color="var(--sand)">
          <Menu />
        </Rise>
        <Rise color="var(--ember)">
          <Inside />
          <House />
        </Rise>
        <Rise color="var(--anil)" rim="var(--paper)" overlap>
          <ElSalvador />
        </Rise>
        <Melt colors="var(--night) 0%, #4c426f 26%, #c98764 56%, #f1cfa9 80%, var(--paper) 100%" className="h-[55vh]" />
        <Visit />
        <Rise color="#1d120e">
          <Finale />
        </Rise>
      </main>
      <Atmosphere />
      <Cursor />
      {/* Last on purpose: it measures the page after every section has set itself up. */}
      <ScrollFx />
    </div>
  );
}
