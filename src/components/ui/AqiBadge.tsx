import React from "react";
import { type AqiSeverity, getAqiToken, severityFromUsAqi } from "./aqi-scale";

export interface AqiBadgeProps {
  severity?: AqiSeverity;
  aqiUS?: number;
  label?: string;
  showValue?: boolean;
  className?: string;
}

/**
 * Displays a color + text AQI severity badge (never conveying level by color alone).
 */
export const AqiBadge = React.memo(function AqiBadge({
  severity,
  aqiUS,
  label,
  showValue = false,
  className = "",
}: AqiBadgeProps) {
  const resolvedSeverity =
    severity ?? (typeof aqiUS === "number" ? severityFromUsAqi(aqiUS) : "moderate");
  const token = getAqiToken(resolvedSeverity);
  const displayLabel = label ?? token.label;

  return (
    <span
      style={{
        backgroundColor: token.badgeBgVar,
        color: token.badgeTextVar,
      }}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-semibold leading-none ${className}`}
    >
      <span
        aria-hidden="true"
        style={{ backgroundColor: token.solidVar }}
        className="h-2 w-2 shrink-0 rounded-full"
      />
      {showValue && typeof aqiUS === "number" && (
        <span className="tabular-nums font-bold">{aqiUS} ·</span>
      )}
      <span>{displayLabel}</span>
    </span>
  );
});
