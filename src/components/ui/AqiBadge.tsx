/**
 * Accessible AQI severity badge pairing semantic icons and text labels with color tokens.
 */

import React from "react";
import { AlertOctagon, AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import { type AqiSeverity, getAqiToken, severityFromUsAqi } from "./aqi-scale";

export interface AqiBadgeProps {
  severity?: AqiSeverity;
  aqiUS?: number;
  label?: string;
  showValue?: boolean;
  className?: string;
}

const SEVERITY_ICONS: Record<AqiSeverity, React.ReactNode> = {
  good: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />,
  moderate: <Info className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />,
  sensitive: <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />,
  unhealthy: <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />,
  "very-unhealthy": (
    <ShieldAlert className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
  ),
  hazardous: <AlertOctagon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />,
};

/**
 * Displays a color + icon + text AQI severity badge (never conveying level by color alone).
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
      {SEVERITY_ICONS[resolvedSeverity]}
      {showValue && typeof aqiUS === "number" && (
        <span className="tabular-nums font-bold">{aqiUS} ·</span>
      )}
      <span>{displayLabel}</span>
    </span>
  );
});
