/**
 * The seam between two sections: instead of a hard edge, one colour melts into the next
 * over part of a screen. `colors` is a CSS gradient colour list, top to bottom.
 */
export function Melt({ colors, className = "h-[38vh]" }: { colors: string; className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none -my-px ${className}`}
      style={{ backgroundImage: `linear-gradient(to bottom, ${colors})` }}
    />
  );
}
