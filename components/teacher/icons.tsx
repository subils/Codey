/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

import type { ReactNode } from "react";

/**
 * Teacher view stroke icons. Same family as the landing (DESIGN.md: one
 * library of stroke icons): 16×16 grid, 1.5px round stroke, currentColor.
 * Decorative: the text next to each icon carries the meaning.
 */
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

export const UsersIcon = ({ className }: P) => (
  <Icon className={className}>
    <circle cx="6" cy="5.5" r="2.3" />
    <path d="M1.8 13.5c.4-2.3 2.1-3.6 4.2-3.6s3.8 1.3 4.2 3.6" />
    <path d="M10.6 3.4a2.3 2.3 0 0 1 0 4.3M11.8 10.2c1.3.4 2.2 1.5 2.4 3.3" />
  </Icon>
);

/** Three shapes: the three topics. */
export const TopicsIcon = ({ className }: P) => (
  <Icon className={className}>
    <rect x="2.2" y="2.2" width="5" height="5" rx="1.4" />
    <circle cx="11.3" cy="4.7" r="2.5" />
    <path d="M4.7 9.4 7.4 13.8H2Z" />
    <rect x="8.8" y="9.3" width="5" height="4.5" rx="2.25" />
  </Icon>
);

export const ChartIcon = ({ className }: P) => (
  <Icon className={className}>
    <path d="M2.5 13.5h11" />
    <path d="M4.5 11V8M8 11V4.5M11.5 11V6.5" />
  </Icon>
);

export const ChevronDown = ({ className }: P) => (
  <Icon className={className}>
    <path d="M4.5 6.5 8 10l3.5-3.5" />
  </Icon>
);

export const ChevronRight = ({ className }: P) => (
  <Icon className={className}>
    <path d="m6.5 4.5 3.5 3.5-3.5 3.5" />
  </Icon>
);

export const ArrowLeft = ({ className }: P) => (
  <Icon className={className}>
    <path d="M13 8H3.5M7.5 4 3.5 8l4 4" />
  </Icon>
);

export const ArrowRight = ({ className }: P) => (
  <Icon className={className}>
    <path d="M3 8h9.5M8.5 4l4 4-4 4" />
  </Icon>
);

/** Panel toggle (double chevron), as in the reference dashboard. */
export const PanelIcon = ({ className }: P) => (
  <Icon className={className}>
    <path d="m4 4.5 3.5 3.5L4 11.5M8.5 4.5 12 8l-3.5 3.5" />
  </Icon>
);

/** AI marker: a four-point spark. */
export const Spark = ({ className }: P) => (
  <Icon className={className}>
    <path d="M8 2.2c.5 2.9 1.9 4.3 4.8 4.8-2.9.5-4.3 1.9-4.8 4.8-.5-2.9-1.9-4.3-4.8-4.8C6.1 6.5 7.5 5.1 8 2.2Z" />
  </Icon>
);

export const Pencil = ({ className }: P) => (
  <Icon className={className}>
    <path d="M10.5 2.8 13.2 5.5 6 12.7l-3.3.6.6-3.3Z" />
    <path d="m9.2 4.1 2.7 2.7" />
  </Icon>
);

export const Send = ({ className }: P) => (
  <Icon className={className}>
    <path d="M14 2 7 9M14 2 9.5 14 7 9 2 6.5Z" />
  </Icon>
);

export const Check = ({ className }: P) => (
  <Icon className={className}>
    <path d="m3.5 8.5 3 3 6-7" />
  </Icon>
);

export const Blocks = ({ className }: P) => (
  <Icon className={className}>
    <rect x="2.5" y="3" width="8" height="4" rx="1.2" />
    <rect x="5.5" y="9" width="8" height="4" rx="1.2" />
  </Icon>
);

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

export const Power = ({ className }: P) => (
  <Icon className={className}>
    <path d="M8 2v5.5" />
    <path d="M4.6 4.2a5 5 0 1 0 6.8 0" />
  </Icon>
);

/** Whole class: three heads. */
export const ClassIcon = ({ className }: P) => (
  <Icon className={className}>
    <circle cx="8" cy="5.2" r="2" />
    <circle cx="3.6" cy="6.6" r="1.5" />
    <circle cx="12.4" cy="6.6" r="1.5" />
    <path d="M4.8 13c0-1.9 1.4-3.4 3.2-3.4s3.2 1.5 3.2 3.4" />
    <path d="M1.5 12.4c0-1.4.9-2.4 2.1-2.4M14.5 12.4c0-1.4-.9-2.4-2.1-2.4" />
  </Icon>
);

/** One student: a single head. */
export const PersonIcon = ({ className }: P) => (
  <Icon className={className}>
    <circle cx="8" cy="5.5" r="2.6" />
    <path d="M3.2 13.8c.4-2.5 2.4-4.2 4.8-4.2s4.4 1.7 4.8 4.2" />
  </Icon>
);

export const Close = ({ className }: P) => (
  <Icon className={className}>
    <path d="m4 4 8 8M12 4l-8 8" />
  </Icon>
);

export const Redo = ({ className }: P) => (
  <Icon className={className}>
    <path d="M12.5 7.5A4.6 4.6 0 1 1 11 4.1" />
    <path d="M12.6 2.4v2.9H9.7" />
  </Icon>
);

/** Announcement to the whole class: a megaphone. */
export const Megaphone = ({ className }: P) => (
  <Icon className={className}>
    <path d="M2.5 6.5v3a1 1 0 0 0 1 1h1.2L11 13V3L4.7 5.5H3.5a1 1 0 0 0-1 1Z" />
    <path d="M5.2 10.6 6 13.5h1.6" />
    <path d="M13 6.2a2.4 2.4 0 0 1 0 3.6" />
  </Icon>
);
