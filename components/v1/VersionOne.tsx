import { Atmosphere } from "@/components/Atmosphere";
import { Cursor } from "@/components/Cursor";
import { Curtain } from "@/components/Curtain";
import { Melt } from "@/components/ui/Melt";
import { Rise } from "@/components/ui/Rise";
import { Header } from "@/components/Header";
import { ScrollFx } from "@/components/ScrollFx";
import { SmoothScroll } from "@/components/SmoothScroll";
import { Hero } from "@/components/sections/Hero";
import { Welcome } from "@/components/sections/Welcome";
import { Pupusas } from "@/components/sections/Pupusas";
import { Menu } from "@/components/sections/Menu";
import { Inside } from "@/components/sections/Inside";
import { House } from "@/components/sections/House";
import { ElSalvador } from "@/components/sections/ElSalvador";
import { Visit } from "@/components/sections/Visit";
import { Footer } from "@/components/sections/Footer";

/**
 * Version one of the site: the light serif, the hero played by the scroll, the welcome
 * and pupusa sections with their photographs, and the brick footer under the page. It was
 * the home page until version two took its place (components/v2/VersionTwo.tsx); it is
 * kept at /v1 so the two can still be compared.
 */
export function VersionOne() {
  return (
    <>
      <Curtain />
      <SmoothScroll />
      <Header />
      {/* The brick of the footer lies under the whole page; the page lifts off it at the end. */}
      <div className="bg-brick">
        {/* How one section gives way to the next, top to bottom:
              street → welcome     the room dissolves into paper (Welcome)
              pupusas → menu       paper deepens to sand behind the drifting words (Pupusas)
              menu → inside        a dark wall rises with an arched window in it; the window grows until you are inside (Inside, lib/archWindow)
              inside → house       the room steps back and the photographs glide in (Inside, House)
              house → El Salvador  the gallery holds still and is covered by a rising arch (House, Rise)
              night → visit        night melts back into morning paper (Melt)
              visit → footer       the page lifts off the brick wall underneath (.uncover) */}
        <main className="relative z-10 rounded-b-[clamp(2rem,6vw,6rem)] bg-paper shadow-[0_40px_80px_-30px_rgb(32_23_20/0.6)] [overflow:clip]">
          <Hero />
          <Welcome />
          <Pupusas />
          <Menu />
          <Rise color="var(--ember)">
            <Inside />
            <House />
          </Rise>
          <Rise color="var(--anil)" rim="var(--paper)" overlap>
            <ElSalvador />
          </Rise>
          <Melt colors="var(--night) 0%, #4c426f 26%, #c98764 56%, #f1cfa9 80%, var(--paper) 100%" className="h-[55vh]" />
          <Visit />
        </main>
        <Footer />
      </div>
      <Atmosphere />
      <Cursor />
      {/* Last on purpose: it measures the page after every section has set itself up. */}
      <ScrollFx />
    </>
  );
}
