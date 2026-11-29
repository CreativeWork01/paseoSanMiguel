"use client";

import { useSyncExternalStore } from "react";
import { business } from "@/content/business";

/** The hour (0–23.99) in Los Angeles right now, whatever the visitor's own time zone. */
function hourInLosAngeles() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: business.timeZone,
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return get("hour") + get("minute") / 60;
}

function subscribe(onChange: () => void) {
  const timer = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(timer);
}

/** "open" | "closed", or null on the server and while the page hydrates. */
const snapshot = () => {
  const hour = hourInLosAngeles();
  return hour >= business.hours.opens && hour < business.hours.closes ? "open" : "closed";
};

/** "Open now · until 9 PM" / "Closed now · opens 9 AM", checked every minute. */
export function OpenStatus({ className = "" }: { className?: string }) {
  const status = useSyncExternalStore(subscribe, snapshot, () => null);
  if (!status) return <span className={className}>&nbsp;</span>;

  const open = status === "open";
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className={`relative inline-flex h-2 w-2 rounded-full ${open ? "bg-palm" : "bg-brick"}`}>
        {open && <span className="absolute inset-0 animate-ping rounded-full bg-palm opacity-60 motion-reduce:hidden" />}
      </span>
      {open ? "Open now · until 9 PM" : "Closed now · opens 9 AM"}
    </span>
  );
}
