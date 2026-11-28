/**
 * Codey's mark: Scratch's "C-block", the block that wraps the code of a loop
 * or an if. It reads as the C of Codey, and the orange block inside it is the
 * code being repeated. The outer shape uses currentColor so it works on light
 * and dark grounds.
 */
const C_BLOCK_PATH =
  "M6 3H26A3 3 0 0 1 29 6V7A3 3 0 0 1 26 10H19.5L18.5 11.6H15.5L14.5 10H12.5A1.5 1.5 0 0 0 11 11.5V20.5A1.5 1.5 0 0 0 12.5 22H26A3 3 0 0 1 29 25V26A3 3 0 0 1 26 29H6A3 3 0 0 1 3 26V6A3 3 0 0 1 6 3Z";

export function CodeyMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <path fill="currentColor" d={C_BLOCK_PATH} />
      <rect x="13.6" y="13.6" width="11.4" height="5.6" rx="1.7" fill="#FF7A00" />
    </svg>
  );
}

/**
 * Round app-icon version (dark disc, white C-block), used as the navbar logo
 * in the same format as the Catalis navbar logo (36×36 disc).
 */
export function CodeyBadge({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true" className={className}>
      <rect width="36" height="36" rx="18" fill="#1D1D1D" />
      <g transform="translate(8.4 8.4) scale(0.6)">
        <path fill="#FFFFFF" d={C_BLOCK_PATH} />
        <rect x="13.6" y="13.6" width="11.4" height="5.6" rx="1.7" fill="#FF7A00" />
      </g>
    </svg>
  );
}
