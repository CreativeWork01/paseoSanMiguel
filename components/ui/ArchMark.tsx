/** The mark: one of the building's brick arches, drawn in the current text colour. */
export function ArchMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 24" fill="none" aria-hidden="true" className={className}>
      <path d="M1 24V10a9 9 0 0 1 18 0v14" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5.5 24V10.5a4.5 4.5 0 0 1 9 0V24" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
