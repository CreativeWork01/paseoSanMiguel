"use client";

import { useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP, MQ } from "@/lib/gsap";
import { menu, menuFootnote, type MenuItem } from "@/content/menu";

const countOf = (index: number) =>
  String(menu[index].groups.reduce((sum, group) => sum + group.items.length, 0)).padStart(2, "0");

function Row({ item }: { item: MenuItem }) {
  return (
    <li data-menu-row className="menu-row border-b border-ink/12 py-5">
      <div className="flex items-baseline gap-4">
        <h4 className="font-display text-[clamp(1.4rem,1.9vw,1.75rem)] leading-tight">{item.name}</h4>
        {item.price && (
          <>
            <span aria-hidden="true" className="menu-leader mb-1 h-px min-w-6 flex-1 self-end bg-ink/15" />
            <span className="shrink-0 text-[0.9375rem] font-medium tabular-nums">{item.price}</span>
          </>
        )}
      </div>
      {item.note && <p className="mt-1 max-w-[46ch] text-[0.9375rem] text-ink/65">{item.note}</p>}
    </li>
  );
}

/**
 * The whole menu as type: a list of sections on the left (tabs), the dishes on the right.
 * Every section is in the page (so it can be found, read and translated); the tabs only
 * choose which one is shown, and its rows rise into place when it is.
 */
export function Menu() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const picked = useRef(false);
  /** True while the section being left fades out, so a second click cannot interrupt it. */
  const leaving = useRef(false);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const rows = gsap.utils.toArray<HTMLElement>(`[data-menu-panel="${active}"] [data-menu-row]`);
        const panel = root.current?.querySelector<HTMLElement>(`[data-menu-panel="${active}"]`);
        const middle = panel ? panel.getBoundingClientRect().left + panel.offsetWidth / 2 : 0;
        // Which side a row is laid in from: the left column from the left, the right from the right.
        const side = (el: HTMLElement) => (el.getBoundingClientRect().left + 8 < middle ? -1 : 1);
        // The list is laid like a floor: each row swings in from its own side and lies flat.
        // Start and end are both spelled out, because the rows of a section left earlier
        // were faded out (see `select`).
        const tween = gsap.fromTo(
          rows,
          {
            x: (_index: number, el: HTMLElement) => side(el) * 90,
            rotationY: (_index: number, el: HTMLElement) => side(el) * 48,
            z: -160,
            transformPerspective: 900,
            transformOrigin: (_index: number, el: HTMLElement) => (side(el) < 0 ? "0% 50%" : "100% 50%"),
            autoAlpha: 0,
          },
          {
            x: 0,
            rotationY: 0,
            z: 0,
            autoAlpha: 1,
            duration: 1.1,
            ease: "expo.out",
            stagger: 0.04,
            clearProps: "transform",
            // On arrival the rows wait for the section to scroll into view; after a tab is
            // chosen they play straight away.
            scrollTrigger: picked.current ? undefined : { trigger: rows[0], start: "top 88%" },
          },
        );
        return () => tween.revert();
      });
      // Sections differ in length: everything below has moved.
      ScrollTrigger.refresh();
    },
    { scope: root, dependencies: [active], revertOnUpdate: true },
  );

  const select = (index: number) => {
    if (index === active || leaving.current) return;
    picked.current = true;

    const show = () => {
      leaving.current = false;
      setActive(index);
      // A long list replaced by a short one can leave the visitor looking at the next section.
      const top = root.current?.querySelector<HTMLElement>("[data-menu-top]");
      if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: "start" });
    };

    // The section on screen is lifted away first; the new one is then laid in its place.
    const rows = root.current?.querySelectorAll(`[data-menu-panel="${active}"] [data-menu-row]`);
    if (!rows?.length || window.matchMedia(MQ.reduced).matches) return show();
    leaving.current = true;
    gsap.to(rows, { autoAlpha: 0, y: -14, duration: 0.28, ease: "power1.in", stagger: 0.006, overwrite: true, onComplete: show });
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (active + step + menu.length) % menu.length;
    select(next);
    root.current?.querySelector<HTMLElement>(`#menu-tab-${menu[next].id}`)?.focus();
  };

  return (
    <section ref={root} id="menu" data-air="dust" className="bg-sand">
      {/* Extra room at the bottom: the next section's arch rises over it. */}
      <div data-recede className="wrap pb-[clamp(9rem,21vw,24rem)] pt-[clamp(6rem,12vw,12rem)]">
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
          <div>
            <p data-reveal className="label mb-6 text-brick">
              Food &amp; drinks
            </p>
            <h2 data-split className="display text-[length:var(--text-title)]">
              The menu
            </h2>
          </div>
          <p data-build="right" className="max-w-[26rem] text-[length:var(--text-lede)] text-ink/75">
            Dish names as they are written in the house. Breakfast, seafood, soups and sixteen pupusas, with something
            cold or hot to drink.
          </p>
        </div>

        <div
          data-menu-top
          className="mt-[clamp(3rem,6vw,6rem)] grid scroll-mt-20 gap-x-[clamp(2rem,6vw,7rem)] gap-y-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]"
        >
          {/* Tabs: a row to swipe on phones, a column that stays in view on wide screens. */}
          <div
            role="tablist"
            aria-label="Menu sections"
            onKeyDown={onKeyDown}
            className="no-scrollbar -mx-[var(--gutter)] flex gap-7 self-start overflow-x-auto px-[var(--gutter)] py-4 lg:sticky lg:top-24 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:p-0"
          >
            {menu.map((section, index) => {
              const selected = index === active;
              return (
                <button
                  key={section.id}
                  id={`menu-tab-${section.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`menu-panel-${section.id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => select(index)}
                  className={`group flex shrink-0 cursor-pointer items-baseline gap-3 text-left transition-colors duration-500 lg:py-1 ${
                    selected ? "text-brick" : "text-ink/45 hover:text-ink"
                  }`}
                >
                  <span className="display whitespace-nowrap text-[clamp(1.6rem,3.6vw,3.75rem)]">
                    {selected ? <em>{section.title}</em> : section.title}
                  </span>
                  <span className="label tabular-nums">{countOf(index)}</span>
                </button>
              );
            })}
          </div>

          <div>
            {menu.map((section, index) => (
              <div
                key={section.id}
                id={`menu-panel-${section.id}`}
                role="tabpanel"
                aria-labelledby={`menu-tab-${section.id}`}
                data-menu-panel={index}
                hidden={index !== active}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 border-b border-ink pb-4">
                  <h3 className="label">{section.spanish}</h3>
                  {section.intro && <p className="text-[0.9375rem] text-ink/70">{section.intro}</p>}
                </div>

                {section.groups.map((group, groupIndex) => (
                  <div key={group.title ?? groupIndex} className={group.title ? (groupIndex ? "mt-12" : "mt-8") : ""}>
                    {group.title && (
                      <p data-menu-row className="label text-brick">
                        {group.title}
                      </p>
                    )}
                    <ul className={`grid gap-x-12 ${section.id === "pupusas" || group.title ? "sm:grid-cols-2" : ""}`}>
                      {group.items.map((item) => (
                        <Row key={item.name} item={item} />
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ))}

            <p className="mt-10 max-w-[52ch] text-[0.8125rem] text-ink/55">{menuFootnote}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
