/**
 * Compact KPI stat tile and best/peak window highlight tile primitives.
 */

import React from "react";

export interface StatTileProps {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  unit?: string;
  helper?: React.ReactNode;
  className?: string;
}

/**
 * Compact KPI metric tile with icon, value, unit, and optional helper text.
 */
export const StatTile = React.memo(function StatTile({
  icon,
  label,
  value,
  unit,
  helper,
  className = "",
}: StatTileProps) {
  return (
    <div
      className={`flex flex-col justify-between rounded-tile border border-border bg-surface-subtle p-4 ${className}`}
    >
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-ink-secondary">
          {icon}
        </div>
        <span className="text-[13px] font-medium text-ink-secondary">{label}</span>
      </div>

      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="tabular-nums text-[30px] font-bold leading-tight tracking-[-0.015em] text-ink">
          {value}
        </span>
        {unit && <span className="text-sm font-normal text-ink-secondary">{unit}</span>}
      </div>

      {helper && <div className="mt-1.5 text-xs text-ink-secondary">{helper}</div>}
    </div>
  );
});

export interface HighlightTileProps {
  variant: "best" | "neutral";
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  helper: React.ReactNode;
  className?: string;
}

/**
 * Highlighted callout tile used for Best Outdoor Window and Peak Smog Hour summaries.
 */
export const HighlightTile = React.memo(function HighlightTile({
  variant,
  icon,
  label,
  value,
  helper,
  className = "",
}: HighlightTileProps) {
  const isBest = variant === "best";

  return (
    <div
      className={`flex h-full flex-col justify-between rounded-tile border p-4 ${
        isBest
          ? "border-success-text/15 bg-success-bg"
          : "border-border bg-surface-subtle"
      } ${className}`}
    >
      <div className="flex items-center gap-2">
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
            isBest
              ? "bg-surface/80 text-success-text"
              : "border border-border bg-surface text-ink-secondary"
          }`}
        >
          {icon}
        </span>
        <span
          className={`text-[13px] font-semibold ${
            isBest ? "text-success-text" : "text-ink-secondary"
          }`}
        >
          {label}
        </span>
      </div>

      <div className="mt-3">
        <div
          className={`tabular-nums text-[28px] font-bold leading-tight tracking-[-0.015em] ${
            isBest ? "text-success-text" : "text-ink"
          }`}
        >
          {value}
        </div>
        <div
          className={`mt-1 text-xs ${
            isBest ? "text-success-text/90" : "text-ink-secondary"
          }`}
        >
          {helper}
        </div>
      </div>
    </div>
  );
});
