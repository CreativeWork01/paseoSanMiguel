/**
 * Infinite marquee (pure CSS, still for reduced motion). The phrase is read once by
 * screen readers; the scrolling copies are decorative.
 */
export function Marquee({
  items,
  className = "",
  duration = 44,
}: {
  items: readonly string[];
  className?: string;
  duration?: number;
}) {
  const row = (
    <div className="flex shrink-0 items-center">
      {items.map((item, index) => (
        <span key={item} className="flex items-center whitespace-nowrap">
          <span className={`px-[0.45em] ${index % 2 ? "italic" : ""}`}>{item}</span>
          <span className="inline-block h-[0.14em] w-[0.14em] rounded-full bg-current opacity-60" />
        </span>
      ))}
    </div>
  );

  return (
    <div className={`overflow-hidden ${className}`}>
      <p className="sr-only">{items.join(", ")}</p>
      <div
        aria-hidden="true"
        className="marquee-track flex w-max"
        style={{ ["--marquee-duration" as string]: `${duration}s` }}
      >
        {row}
        {row}
      </div>
    </div>
  );
}
