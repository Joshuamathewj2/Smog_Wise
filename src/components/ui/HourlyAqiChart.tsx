/**
 * 24-hour PM2.5 dispersion curve with decorative SVG overlay, keyboard-accessible bars,
 * and a visually hidden .sr-only list text twin (WCAG 2.2 AA SC 1.1.1).
 */

"use client";

import React, { useMemo, useState } from "react";
import { Clock, Database } from "lucide-react";
import type { AqiData, HourlyAqiPoint } from "@/types";
import { AQI_LEGEND_ORDER, AQI_TOKENS, getAqiToken, severityFromPm25 } from "./aqi-scale";
import { Card } from "./Card";
import { HourlyBarItem } from "./HourlyBarItem";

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

  const points: HourlyAqiPoint[] = useMemo(() => aqi.hourly.slice(0, 24), [aqi.hourly]);
  const rawMax = points.length > 0 ? Math.max(...points.map((p) => p.pm25)) : 300;
  const yCeiling = rawMax <= 300 ? 300 : Math.ceil(rawMax / 100) * 100;
  const yTicks = [
    yCeiling,
    Math.round(yCeiling * 0.75),
    Math.round(yCeiling * 0.5),
    Math.round(yCeiling * 0.25),
    0,
  ];
  const bestStartHour = Number.parseInt(aqi.bestWindow.startLabel, 10);

  const sparklinePath = useMemo(() => {
    if (points.length < 2) return "";
    return points
      .map((pt, idx) => {
        const x = ((idx + 0.5) / points.length) * 1000;
        const y = 200 - Math.max(4, Math.min(196, (pt.pm25 / yCeiling) * 196));
        return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }, [points, yCeiling]);

  return (
    <Card
      id="forecast"
      as="section"
      aria-label={`24-hour air quality forecast for ${aqi.city}`}
      className="scroll-mt-24"
    >
      <div className="flex flex-col justify-between gap-3 xl:flex-row xl:items-start">
        <div className="min-w-0">
          <h2 className="text-card-title text-ink">
            Today&apos;s Hourly PM2.5 Dispersion Curve (µg/m³)
          </h2>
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

      {points.length > 0 ? (
        <div className="mt-6 overflow-x-auto pb-1">
          <ul className="sr-only" aria-label={`Hourly AQI and PM2.5 readings for ${aqi.city}`}>
            {points.map((point) => {
              const hr = Number.parseInt(point.hourLabel, 10);
              const isBest =
                point.hourLabel === aqi.bestWindow.startLabel || hr === (bestStartHour + 1) % 24;
              const token = getAqiToken(severityFromPm25(point.pm25));
              return (
                <li key={point.time}>
                  {point.hourLabel}: US AQI {point.aqiUS} ({token.label}), PM2.5 {point.pm25} µg/m³
                  {isBest ? " — Best Outdoor Window" : ""}
                </li>
              );
            })}
          </ul>

          <div className="min-w-[640px]">
            <div className="flex gap-3">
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

              <div className="relative h-52 flex-1">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex flex-col justify-between"
                >
                  {yTicks.map((val) => (
                    <div key={val} className="w-full border-b border-border" />
                  ))}
                </div>

                {sparklinePath && (
                  <svg
                    aria-hidden="true"
                    role="presentation"
                    viewBox="0 0 1000 200"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                  >
                    <path
                      d={sparklinePath}
                      fill="none"
                      stroke="var(--text-primary)"
                      strokeOpacity="0.22"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}

                <div className="relative z-10 flex h-full items-end gap-1.5 px-1">
                  {points.map((point, idx) => {
                    const hr = Number.parseInt(point.hourLabel, 10);
                    const isBest =
                      point.hourLabel === aqi.bestWindow.startLabel ||
                      hr === (bestStartHour + 1) % 24;
                    return (
                      <HourlyBarItem
                        key={point.time}
                        point={point}
                        index={idx}
                        totalPoints={points.length}
                        yCeiling={yCeiling}
                        isBest={isBest}
                        isHovered={hoveredIdx === idx}
                        onHoverChange={setHoveredIdx}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            <div aria-hidden="true" className="mt-2 flex gap-3">
              <div className="w-9 shrink-0" />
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

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-[13px] text-ink-secondary">
        <span className="inline-flex items-center gap-2">
          <Database className="h-4 w-4 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
          <span>
            <strong className="font-semibold text-ink">Source:</strong> {aqi.sourceLabel}
          </span>
        </span>
        <span className="tabular-nums inline-flex items-center gap-2">
          <Clock className="h-4 w-4 shrink-0 text-ink-secondary" strokeWidth={1.75} aria-hidden="true" />
          <span>
            Measured: {aqi.timestamp} ({ageText}) · TZ {aqi.timezone}
          </span>
        </span>
      </div>
    </Card>
  );
});
