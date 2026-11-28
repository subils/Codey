/**
 * Codey's isotype: stacked code blocks that snap into each other.
 * Source of truth: public/brand/codey-icon-black.svg (viewBox 178×190).
 * The shapes use currentColor, so the mark is black on light grounds and
 * white on dark ones.
 */
const ISOTYPE_VIEWBOX = "0 0 178 190";

function IsotypeShapes() {
  return (
    <>
      <path d="M56 0H159Q178 0 178 19V37Q178 56 159 56H78Q64 56 64 69Q64 83 50 83H16Q0 83 0 67V39Q0 23 16 23H39Q44 23 44 17V13Q44 0 56 0Z" />
      <path d="M87 68H159Q178 68 178 87V117Q178 136 159 136H78Q55 136 55 155Q55 170 40 170H16Q0 170 0 154V136Q0 120 16 120H22Q27 120 27 114V108Q27 94 41 94H68Q75 94 75 87V81Q75 68 87 68Z" />
      <rect x="66" y="148" width="81" height="42" rx="13" />
    </>
  );
}

/** The bare isotype in the current text color. */
export function CodeyMark({ className }: { className?: string }) {
  return (
    <svg viewBox={ISOTYPE_VIEWBOX} fill="currentColor" aria-hidden="true" className={className}>
      <IsotypeShapes />
    </svg>
  );
}

/**
 * Round app-icon version: white isotype on a dark disc. Used as the navbar
 * logo, in the same format as the Catalis navbar logo.
 */
export function CodeyBadge({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true" className={className}>
      <rect width="36" height="36" rx="18" fill="#1D1D1D" />
      {/* 178×190 isotype scaled to ~19px tall and centered in the disc */}
      <g fill="#FFFFFF" transform="translate(9.1 8.5) scale(0.1)">
        <IsotypeShapes />
      </g>
    </svg>
  );
}

/** Isotype + wordmark. */
export function CodeyLogo({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-[8px] ${className ?? ""}`}>
      <CodeyMark className="h-[22px] w-auto" />
      <span className="text-[19px] leading-none font-semibold tracking-[-0.035em]">Codey</span>
    </span>
  );
}
