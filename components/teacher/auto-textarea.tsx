/* Teacher view. Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

"use client";

import { useLayoutEffect, useRef, useState, type TextareaHTMLAttributes } from "react";

import { fieldClass } from "./ui";

type AutoTextareaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "rows" | "style"> & {
  value: string;
  minRows?: number;
  maxRows?: number;
};

/**
 * A textarea that grows with its text between `minRows` and `maxRows`, with
 * no resize handle and no jump: the height is measured on a hidden twin (so
 * the visible field never collapses to measure), a whole draft arriving
 * glides to its height, and typing grows one line at a time. Past
 * `maxRows` it scrolls.
 */
export function AutoTextarea({ value, minRows = 3, maxRows = 8, className = "", ...props }: AutoTextareaProps) {
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const twinRef = useRef<HTMLTextAreaElement>(null);
  const [box, setBox] = useState<{ height: number; glide: boolean; scroll: boolean } | null>(null);

  useLayoutEffect(() => {
    const field = fieldRef.current;
    const twin = twinRef.current;
    if (!field || !twin) return;

    const measure = () => {
      const style = getComputedStyle(field);
      const fontSize = parseFloat(style.fontSize) || 14;
      const line = parseFloat(style.lineHeight) || fontSize * 1.5;
      const chrome =
        parseFloat(style.paddingTop) +
        parseFloat(style.paddingBottom) +
        parseFloat(style.borderTopWidth) +
        parseFloat(style.borderBottomWidth);
      twin.style.width = `${field.offsetWidth}px`;
      twin.value = value || props.placeholder?.toString() || "";
      const content = twin.scrollHeight + parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
      const min = minRows * line + chrome;
      const max = maxRows * line + chrome;
      const height = Math.round(Math.min(max, Math.max(min, content)));
      setBox((prev) => {
        if (prev && prev.height === height) return prev;
        // A big change (an AI draft, a cleared field) glides; a new line while typing does not.
        const glide = prev !== null && Math.abs(prev.height - height) > line * 1.5;
        return { height, glide, scroll: content > max };
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(field);
    return () => observer.disconnect();
  }, [value, minRows, maxRows, props.placeholder]);

  const classes = `${fieldClass} block resize-none ${className}`;

  return (
    <div className="relative">
      <textarea
        ref={fieldRef}
        value={value}
        rows={minRows}
        {...props}
        className={`${classes} ${box?.scroll ? "overflow-y-auto" : "overflow-y-hidden"}`}
        style={
          box
            ? {
                height: box.height,
                transition: box.glide
                  ? "height 320ms var(--ease-calm), border-color 160ms var(--ease-calm), box-shadow 160ms var(--ease-calm)"
                  : undefined,
              }
            : undefined
        }
      />
      <textarea
        ref={twinRef}
        aria-hidden="true"
        tabIndex={-1}
        readOnly
        rows={1}
        className={`${classes} pointer-events-none invisible absolute top-0 left-0 h-0 overflow-hidden`}
      />
    </div>
  );
}
