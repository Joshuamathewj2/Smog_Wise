"use client";

import React, { useState } from "react";
import { Clock, Database } from "lucide-react";
import type { AqiData, HourlyAqiPoint } from "@/types";
import { Card } from "./Card";
import { AQI_LEGEND_ORDER, AQI_TOKENS, getAqiToken, severityFromPm25 } from "./aqi-scale";

export interface HourlyAqiChartProps {
  aqi: AqiData;
  ageText: string;
}

/**
 * Interactive 24-hour PM2.5 dispersion curve highlighting the cleanest daytime outdoor window.
 */
export const HourlyAqiChart = React.memo(function HourlyAqiChart({
  aqi,
  ageText,
}: HourlyAqiChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const points: HourlyAqiPoint[] = aqi.hourly.slice(0, 24);
  const rawMax = points.length > 0 ? Math.max(...points.map((p) => p.pm25)) : 300;
  // Standard visible Y-axis is 0–300; step cleanly if extreme winter haze exceeds 300
  const yCeiling = rawMax <= 300 ? 300 : Math.ceil(rawMax / 100) * 100;
  const yTicks = [
    yCeiling,
    Math.round(yCeiling * 0.75),
    Math.round(yCeiling * 0.5),
    Math.round(yCeiling * 0.25),
    0,
  ];

  const bestStartHour = Number.parseInt(aqi.bestWindow.startLabel, 10);

  return (
    <Card id="forecast" as="section" aria-label={`24-hour air quality forecast for ${aqi.city}`} className="scroll-mt-24">
      {/* Header + Inline Color Legend */}
      <div className="flex flex-col justify-between gap-3 xl:flex-row xl:items-start">
        <div className="min-w-0">
          <h3 className="text-card-title text-ink">
            Today&apos;s Hourly PM2.5 Dispersion Curve (µg/m³)
          </h3>
          <p className="mt-0.5 text-sm text-ink-secondary">
            Best outdoor window highlighted in green:{" "}
            <strong className="tabular-nums font-semibold text-ink">
              {aqi.bestWindow.startLabel}–{aqi.bestWindow.endLabel}
            </strong>{" "}
            (<span className="tabular-nums">~{aqi.bestWindow.avgPm25} µg/m³</span>, Avg AQI{" "}
            <span className="tabular-nums">~{aqi.bestWindow.avgAqi}</span>)
          </p>
        </div>

        <div
          aria-label="AQI color scale legend"
          className="flex shrink-0 flex-wrap items-center gap-x-2.5 gap-y-1.5 pt-0.5 text-[11.5px] text-ink-secondary xl:flex-nowrap"
        >
          {AQI_LEGEND_ORDER.map((sev) => {
            const t = AQI_TOKENS[sev];
            return (
              <span key={sev} className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: t.solidVar }}
                  className="h-2.5 w-2.5 rounded-[3px]"
                />
                <span>{t.shortLabel}</span>
              </span>
            );
          })}
        </div>
      </div>

      {/* Plot Area (horizontally scrollable on <768px) */}
      {points.length > 0 ? (
        <div className="mt-6 overflow-x-auto pb-1">
          <div
            className="min-w-[640px]"
            role="img"
            aria-label={`Hourly PM2.5 chart for ${aqi.city}, lowest around ${aqi.bestWindow.startLabel} at ${aqi.bestWindow.avgPm25} ug/m3, peaking around ${aqi.peakWindow.hourLabel} at ${aqi.peakWindow.pm25} ug/m3`}
          >
            <div className="flex gap-3">
              {/* Y-Axis Labels */}
              <div
                aria-hidden="true"
                className="tabular-nums flex h-52 w-9 shrink-0 flex-col justify-between text-right text-xs text-ink-secondary"
              >
                {yTicks.map((val) => (
                  <span key={val} className="leading-none">
                    {val}
                  </span>
                ))}
              </div>

              {/* Gridlines + Bars */}
              <div className="relative h-52 flex-1">
                {/* Light horizontal gridlines */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex flex-col justify-between"
                >
                  {yTicks.map((val) => (
                    <div key={val} className="w-full border-b border-border" />
                  ))}
                </div>

                {/* Bars Row */}
                <div className="relative z-10 flex h-full items-end gap-1.5 px-1">
                  {points.map((point, idx) => {
                    const hr = Number.parseInt(point.hourLabel, 10);
                    const isBest =
                      point.hourLabel === aqi.bestWindow.startLabel ||
                      hr === (bestStartHour + 1) % 24;
                    const sev = severityFromPm25(point.pm25);
                    const token = getAqiToken(sev);
                    const barColor = isBest ? "var(--aqi-good)" : token.solidVar;
                    const heightPct = Math.max(
                      4,
                      Math.min(100, Math.round((point.pm25 / yCeiling) * 100))
                    );
                    const isHovered = hoveredIdx === idx;

                    return (
                      <div
                        key={point.time}
                        tabIndex={0}
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        onFocus={() => setHoveredIdx(idx)}
                        onBlur={() => setHoveredIdx(null)}
                        aria-label={`${point.hourLabel}: PM2.5 ${point.pm25} micrograms per cubic meter, US AQI ${point.aqiUS} (${token.label})${isBest ? ", Best Outdoor Window" : ""}`}
                        className="group relative flex h-full flex-1 flex-col items-center justify-end focus:outline-none"
                      >
                        {/* Interactive Hover/Focus Tooltip */}
                        {isHovered && (
                          <div
                            role="tooltip"
                            className={`pointer-events-none absolute bottom-full z-30 mb-2 w-44 rounded-tile border border-border bg-surface p-2.5 text-xs shadow-card ${
                              idx < 3
                                ? "left-0"
                                : idx > points.length - 4
                                  ? "right-0"
                                  : "left-1/2 -translate-x-1/2"
                            }`}
                          >
                            <div className="flex items-center justify-between font-semibold text-ink">
                              <span className="tabular-nums">{point.hourLabel}</span>
                              <span
                                style={{ color: isBest ? "var(--success-text)" : token.badgeTextVar }}
                              >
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

                        <div
                          style={{
                            height: `${heightPct}%`,
                            backgroundColor: barColor,
                          }}
                          className={`w-full rounded-t-[4px] transition-opacity duration-150 group-hover:opacity-85 group-focus-visible:ring-2 group-focus-visible:ring-primary ${
                            isBest ? "ring-1 ring-aqi-good/50 ring-offset-1" : ""
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* X-Axis Labels every 2 hours (00:00, 02:00 ...) */}
            <div className="mt-2 flex gap-3">
              <div className="w-9 shrink-0" aria-hidden="true" />
              <div className="flex flex-1 px-1">
                {points.map((point, idx) => (
                  <div key={point.time} className="flex-1 text-center">
                    {idx % 2 === 0 && (
                      <span className="tabular-nums text-[11px] font-medium text-ink-secondary">
                        {point.hourLabel}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-tile border border-border bg-surface-subtle p-4 text-sm text-ink-secondary">
          Hourly dispersion curve is unavailable for this backup station reading. Best daytime
          estimate:{" "}
          <strong className="tabular-nums text-ink">
            {aqi.bestWindow.startLabel}–{aqi.bestWindow.endLabel}
          </strong>
          .
        </div>
      )}

      {/* Mandatory Data Source & Timestamp Footer Row */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-[13px] text-ink-secondary">
        <span className="inline-flex items-center gap-2">
          <Database className="h-4 w-4 shrink-0 text-primary" strokeWidth={1.75} />
          <span>
            <strong className="font-semibold text-ink">Source:</strong> {aqi.sourceLabel}
          </span>
        </span>
        <span className="tabular-nums inline-flex items-center gap-2">
          <Clock className="h-4 w-4 shrink-0 text-ink-secondary" strokeWidth={1.75} />
          <span>
            Measured: {aqi.timestamp} ({ageText}) · TZ {aqi.timezone}
          </span>
        </span>
      </div>
    </Card>
  );
});
