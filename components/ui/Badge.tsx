import type { ReactNode } from "react";

const RADIUS = 78;
const AROUND = 2 * Math.PI * RADIUS;

/**
 * A round seal: words set in a ring that turns as the page is scrolled (ScrollFx,
 * data-spin), around something that stays upright in the middle. The ring is decorative;
 * what it says is also said in the text beside it.
 */
export function Badge({ text, children, className = "" }: { text: string; children: ReactNode; className?: string }) {
  return (
    <div aria-hidden="true" className={`relative grid aspect-square place-items-center rounded-full ${className}`}>
      <svg data-spin viewBox="0 0 200 200" className="absolute inset-0 h-full w-full">
        <defs>
          <path id="badge-ring" d={`M100 100m-${RADIUS} 0a${RADIUS} ${RADIUS} 0 1 1 ${RADIUS * 2} 0a${RADIUS} ${RADIUS} 0 1 1 -${RADIUS * 2} 0`} />
        </defs>
        <text fill="currentColor" fontSize="13" fontWeight="600" style={{ textTransform: "uppercase" }}>
          <textPath href="#badge-ring" textLength={Math.floor(AROUND) - 2} lengthAdjust="spacing">
            {text}
          </textPath>
        </text>
      </svg>
      {children}
    </div>
  );
}
