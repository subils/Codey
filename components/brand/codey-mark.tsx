/**
 * Codey's mark: Scratch's "C-block", the block that wraps the code of a loop
 * or an if. It reads as the C of Codey, and the orange block inside it is the
 * code being repeated. The outer shape uses currentColor so it works on light
 * and dark grounds.
 */
export function CodeyMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <path
        fill="currentColor"
        d="M6 3H26A3 3 0 0 1 29 6V7A3 3 0 0 1 26 10H19.5L18.5 11.6H15.5L14.5 10H12.5A1.5 1.5 0 0 0 11 11.5V20.5A1.5 1.5 0 0 0 12.5 22H26A3 3 0 0 1 29 25V26A3 3 0 0 1 26 29H6A3 3 0 0 1 3 26V6A3 3 0 0 1 6 3Z"
      />
      <rect x="13.6" y="13.6" width="11.4" height="5.6" rx="1.7" fill="#FF7A00" />
    </svg>
  );
}

/** Mark + wordmark, as used in the navbar. */
export function CodeyLogo({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-[7px] ${className ?? ""}`}>
      <CodeyMark className="size-[24px]" />
      <span className="text-[19px] leading-none font-semibold tracking-[-0.035em]">Codey</span>
    </span>
  );
}
