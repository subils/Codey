/**
 * Codey's mark: the "loops" character from DESIGN.md (a four-lobed flower in
 * orange with a calm, closed-eye face). Our own drawing, not a reference logo.
 */
export function CodeyMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <path
        fill="#FF7A00"
        d="M32 6c7.7 0 13.4 5.4 14 12.4C53.6 19 58 24.6 58 32s-4.4 13-12 13.6C45.4 52.6 39.7 58 32 58s-13.4-5.4-14-12.4C10.4 45 6 39.4 6 32s4.4-13 12-13.6C18.6 11.4 24.3 6 32 6Z"
      />
      <g fill="none" stroke="#161616" strokeWidth="2.8" strokeLinecap="round">
        <path d="M22.5 29.5c1.4 2 4.4 2 5.8 0" />
        <path d="M35.7 29.5c1.4 2 4.4 2 5.8 0" />
        <path d="M26 37c3.4 3.6 8.6 3.6 12 0" />
      </g>
    </svg>
  );
}
