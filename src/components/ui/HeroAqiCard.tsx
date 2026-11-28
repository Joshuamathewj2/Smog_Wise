/**
 * Hero US AQI summary card with 3-hour trend indicator and assertive severe-smog alerts.
 */

import React from "react";
import { AlertTriangle, CheckCircle2, Minus, TrendingDown, TrendingUp } from "lucide-react";
import { SEVERE_AQI_ALERT_THRESHOLD } from "@/constants/aqi";
import type { AqiData } from "@/types";
import { AqiBadge } from "./AqiBadge";
import { getAqiToken } from "./aqi-scale";

export interface HeroAqiCardProps {
  aqi: AqiData;
}

/**
 * Hero US AQI card displaying city reading, 3-hour trend, severity badge, and health alert.
 */
export const HeroAqiCard = React.memo(function HeroAqiCard({ aqi }: HeroAqiCardProps) {
  const token = getAqiToken(aqi.category.severity);
  const isHealthy = aqi.category.severity === "good";
  const isSevereAlert =
    aqi.aqiUS > SEVERE_AQI_ALERT_THRESHOLD ||
    aqi.category.severity === "very-unhealthy" ||
    aqi.category.severity === "hazardous";

  const TrendIcon =
    aqi.trend === "rising" ? TrendingUp : aqi.trend === "falling" ? TrendingDown : Minus;

  const trendText =
    aqi.trend === "rising"
      ? "Rising next 3 hrs"
      : aqi.trend === "falling"
        ? "Improving next 3 hrs"
        : "Steady next 3 hrs";

  return (
    <div
      className="relative flex h-full flex-col justify-between overflow-hidden rounded-card border border-border bg-surface p-6 shadow-card"
    >
      {/* Soft AQI level tint wash */}
      <div
        aria-hidden="true"
        style={{ backgroundColor: token.tintVar }}
        className="pointer-events-none absolute inset-0"
      />

      {/* 5px Left Accent Bar in AQI Level Color */}
      <div
        aria-hidden="true"
        style={{ backgroundColor: token.solidVar }}
        className="absolute inset-y-0 left-0 w-[5px]"
      />

      {/* Faint architectural skyline watermark (~8% opacity) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 260 110"
        fill="none"
        className="pointer-events-none absolute bottom-0 right-0 h-28 w-64 select-none text-ink opacity-[0.07]"
      >
        <path
          d="M8 110V78h22V56h18v54M48 110V42h28v68M84 110V64h20V48h16v16h14v46M142 110V30l18-14 18 14v80M186 110V58h26v52M220 110V44h28v66"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M150 110V74a10 10 0 0 1 20 0v36"
          stroke="currentColor"
          strokeWidth="2"
        />
      </svg>

      {/* Top Row: City Name + Level Badge */}
      <div className="relative z-10 flex flex-wrap items-start justify-between gap-3 pl-2">
        <div>
          <h2 className="text-[22px] font-bold tracking-tight text-ink">{aqi.city}</h2>
          <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/90 px-2.5 py-0.5 text-xs font-medium text-ink-secondary">
            <TrendIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{trendText}</span>
          </div>
        </div>

        <AqiBadge severity={aqi.category.severity} label={aqi.category.label} />
      </div>

      {/* Center: Big US AQI Metric */}
      <div className="relative z-10 my-6 pl-2">
        <div className="text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-secondary">
          US AQI
        </div>
        <div className="mt-1">
          <span className="tabular-nums text-[76px] font-bold leading-none tracking-[-0.03em] text-ink sm:text-[84px]">
            {aqi.aqiUS}
          </span>
        </div>
      </div>

      {/* Bottom: Health Alert Row (assertive alert for severe/hazardous smog) */}
      <div
        role={isSevereAlert ? "alert" : "status"}
        aria-live={isSevereAlert ? "assertive" : "polite"}
        aria-atomic="true"
        className="relative z-10 rounded-tile border border-border bg-surface/90 p-3.5 pl-4"
      >
        <div className="flex items-start gap-2.5">
          {isHealthy ? (
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-success-text"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          ) : (
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-alert-text"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          )}
          <div className="text-sm leading-relaxed">
            <span
              className={`font-bold ${
                isHealthy ? "text-success-text" : "text-alert-text"
              }`}
            >
              {isHealthy ? "Air Quality Advisory: " : "Health Alert: "}
            </span>
            <span className="text-ink-secondary">{aqi.category.summary}</span>
          </div>
        </div>
      </div>
    </div>
  );
});
