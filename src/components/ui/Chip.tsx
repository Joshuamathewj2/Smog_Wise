/**
 * Selectable filter chips and compact semantic status pill badges.
 */

import React from "react";

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

/**
 * Interactive selectable pill chip button.
 */
export const Chip = React.memo(function Chip({
  selected = false,
  className = "",
  type = "button",
  children,
  ...rest
}: ChipProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 ${
        selected
          ? "border-primary bg-primary text-white"
          : "border-border bg-surface text-ink-secondary hover:bg-surface-subtle hover:text-ink"
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
});

export interface PillBadgeProps {
  tone?: "neutral" | "success" | "warning" | "primary";
  dot?: boolean;
  children: React.ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<NonNullable<PillBadgeProps["tone"]>, string> = {
  neutral: "bg-surface-subtle text-ink-secondary border border-border",
  success: "bg-success-bg text-success-text",
  warning: "bg-warning-bg text-warning-text",
  primary: "bg-primary text-white",
};

/**
 * Compact status or metric pill badge.
 */
export const PillBadge = React.memo(function PillBadge({
  tone = "neutral",
  dot = false,
  children,
  className = "",
}: PillBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold leading-none ${TONE_CLASSES[tone]} ${className}`}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full ${
            tone === "success"
              ? "bg-aqi-good"
              : tone === "warning"
                ? "bg-aqi-sensitive"
                : "bg-current"
          }`}
        />
      )}
      {children}
    </span>
  );
});
