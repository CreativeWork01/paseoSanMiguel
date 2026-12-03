/** How many times the words are set side by side: enough to cover the widest screen and one copy more. */
const COPIES = 6;

/**
 * A line of words that never stops, with a small brick dot between them. The movement is
 * ScrollFx's ("data-marquee"): it drifts by itself and is hurried along by the scroll.
 * Decoration only: the same words are in the page as ordinary text elsewhere.
 */
export function Ticker({ words, className = "" }: { words: readonly string[]; className?: string }) {
  return (
    <div data-marquee aria-hidden="true" className={`overflow-hidden ${className}`}>
      <div className="marquee">
        {Array.from({ length: COPIES }, (_, copy) => (
          <span key={copy} className="flex shrink-0 items-center">
            {words.map((word) => (
              <span key={word} className="flex items-center">
                <span className="px-[clamp(1.25rem,2.4vw,2.5rem)]">{word}</span>
                <span className="h-[0.3rem] w-[0.3rem] shrink-0 rounded-full bg-brick" />
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}
