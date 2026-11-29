"use client";

/**
 * A script that must run during HTML parsing, before first paint (see the Next.js guide
 * "Preventing flash before hydration"). It executes from the server HTML; on the client
 * React only sees an inert text/plain tag, which avoids the script-in-render warning.
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
