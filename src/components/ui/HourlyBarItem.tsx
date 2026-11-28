/**
 * Interactive keyboard-accessible bar item with hover/focus tooltip for HourlyAqiChart.
 */

"use client";

import React from "react";
import type { HourlyAqiPoint } from "@/types";
import { getAqiToken, severityFromPm25 } from "./aqi-scale";

export interface HourlyBarItemProps {
  point: HourlyAqiPoint;
  index: number;
  totalPoints: number;
  yCeiling: number;
  isBest: boolean;
  isHovered: boolean;
  onHoverChange: (index: number | null) => void;
}

/**
 * Renders a single hourly PM2.5 bar trigger with visible focus and dismissible tooltip.
 */
export const HourlyBarItem = React.memo(function HourlyBarItem({
  point,
  index,
  totalPoints,
  yCeiling,
  isBest,
  isHovered,
  onHoverChange,
}: HourlyBarItemProps) {
  const token = getAqiToken(severityFromPm25(point.pm25));
  const barColor = isBest ? "var(--aqi-good)" : token.solidVar;
  const heightPct = Math.max(4, Math.min(100, Math.round((point.pm25 / yCeiling) * 100)));

  const tooltipAlignClass =
    index < 3
      ? "left-0"
      : index > totalPoints - 4
        ? "right-0"
        : "left-1/2 -translate-x-1/2";

  return (
    <button
      type="button"
      onMouseEnter={() => onHoverChange(index)}
      onMouseLeave={() => onHoverChange(null)}
      onFocus={() => onHoverChange(index)}
      onBlur={() => onHoverChange(null)}
      onKeyDown={(e) => {
        if (e.key === "Escape") onHoverChange(null);
      }}
      aria-label={`${point.hourLabel}: PM2.5 ${point.pm25} µg/m³, US AQI ${point.aqiUS}, ${token.label}${isBest ? ", Best Outdoor Window" : ""}`}
      className="group relative flex h-full min-w-[20px] flex-1 flex-col items-center justify-end border-0 bg-transparent p-0"
    >
      {isHovered && (
        <div
          role="tooltip"
          className={`pointer-events-none absolute bottom-full z-30 mb-2 w-44 rounded-tile border border-border bg-surface p-2.5 text-left text-xs shadow-card ${tooltipAlignClass}`}
        >
          <div className="flex items-center justify-between font-semibold text-ink">
            <span className="tabular-nums">{point.hourLabel}</span>
            <span style={{ color: isBest ? "var(--success-text)" : token.badgeTextVar }}>
              {isBest ? "Best Window" : token.shortLabel}
            </span>
          </div>
          <div className="tabular-nums mt-1 text-ink-secondary">
            PM2.5: <strong className="text-ink">{point.pm25}</strong> µg/m³
          </div>
          <div className="tabular-nums text-ink-secondary">
            US AQI: <strong className="text-ink">{point.aqiUS}</strong>
          </div>
        </div>
      )}

      <span
        aria-hidden="true"
        style={{ height: `${heightPct}%`, backgroundColor: barColor }}
        className={`block w-full rounded-t-[4px] transition-opacity duration-150 group-hover:opacity-85 ${
          isBest ? "ring-1 ring-aqi-good/50 ring-offset-1" : ""
        }`}
      />
    </button>
  );
});
