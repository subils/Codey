/**
 * Landing stroke icons. One family: 16×16 grid, 1.5px round stroke,
 * currentColor, no fills (except tiny dots). Decorative by default.
 */
import type { ReactNode } from "react";

function Icon({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}

type P = { className?: string };

export const ChevronDown = ({ className }: P) => (
  <Icon className={className}>
    <path d="M4.5 6.5 8 10l3.5-3.5" />
  </Icon>
);

export const Check = ({ className }: P) => (
  <Icon className={className}>
    <path d="m3.5 8.5 3 3 6-7" />
  </Icon>
);

export const Cross = ({ className }: P) => (
  <Icon className={className}>
    <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
  </Icon>
);

/** AI marker: a four-point spark. */
export const Spark = ({ className }: P) => (
  <Icon className={className}>
    <path d="M8 2.2c.5 2.9 1.9 4.3 4.8 4.8-2.9.5-4.3 1.9-4.8 4.8-.5-2.9-1.9-4.3-4.8-4.8C6.1 6.5 7.5 5.1 8 2.2Z" />
    <path d="M12.6 10.8c.2 1 .7 1.5 1.7 1.7-1 .2-1.5.7-1.7 1.7-.2-1-.7-1.5-1.7-1.7 1-.2 1.5-.7 1.7-1.7Z" />
  </Icon>
);

/** Two stacked blocks. */
export const Blocks = ({ className }: P) => (
  <Icon className={className}>
    <rect x="2.5" y="3" width="8" height="4" rx="1.2" />
    <rect x="5.5" y="9" width="8" height="4" rx="1.2" />
  </Icon>
);

/** Lines of text with a speech tail: "explain". */
export const Explain = ({ className }: P) => (
  <Icon className={className}>
    <path d="M3 3.5h10a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H8l-3 2.5v-2.5H3a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1Z" />
    <path d="M5 6.5h6M5 8.8h3.5" />
  </Icon>
);

export const Bulb = ({ className }: P) => (
  <Icon className={className}>
    <path d="M6 12.5h4M6.6 14.5h2.8" />
    <path d="M8 1.8a4.4 4.4 0 0 0-2.6 8c.4.3.6.7.6 1.2v.3h4V11c0-.5.2-.9.6-1.2A4.4 4.4 0 0 0 8 1.8Z" />
  </Icon>
);

export const Users = ({ className }: P) => (
  <Icon className={className}>
    <circle cx="6" cy="5.5" r="2.3" />
    <path d="M1.8 13.5c.4-2.3 2.1-3.6 4.2-3.6s3.8 1.3 4.2 3.6" />
    <path d="M10.6 3.4a2.3 2.3 0 0 1 0 4.3M11.8 10.2c1.3.4 2.2 1.5 2.4 3.3" />
  </Icon>
);

export const ArrowRight = ({ className }: P) => (
  <Icon className={className}>
    <path d="M2.5 8h10M8.5 4l4 4-4 4" />
  </Icon>
);

export const Undo = ({ className }: P) => (
  <Icon className={className}>
    <path d="M5.5 3.5 2.5 6.5l3 3" />
    <path d="M2.5 6.5h7a4 4 0 0 1 0 8H7" />
  </Icon>
);

export const Grid = ({ className }: P) => (
  <Icon className={className}>
    <rect x="2.5" y="2.5" width="11" height="11" rx="2" />
    <path d="M2.5 6.2h11M2.5 9.8h11" />
  </Icon>
);
