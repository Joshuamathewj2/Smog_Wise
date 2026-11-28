/**
 * Live hyperlocal AQI overview section combining HeroAqiCard, pollutant tiles, and 24h chart.
 */

"use client";

import React from "react";
import { AlertTriangle, Clock, CloudFog, Gauge, RefreshCw, Sun, Wind } from "lucide-react";
import type { AqiData } from "@/types";
import { Button } from "./ui/Button";
import { Card, CardHeader } from "./ui/Card";
import { HeroAqiCard } from "./ui/HeroAqiCard";
import { HourlyAqiChart } from "./ui/HourlyAqiChart";
import { HighlightTile, StatTile } from "./ui/StatTile";

export interface AqiCardProps {
  aqi: AqiData;
  onRefresh: () => void;
  refreshing: boolean;
}

function formatAgeMinutes(timestampIso: string): string {
  const diffMin = Math.max(0, Math.round((Date.now() - Date.parse(timestampIso)) / 60000));
  if (!Number.isFinite(diffMin)) return "recently";
  if (diffMin < 2) return "just now";
  if (diffMin < 60) return `${diffMin} min ago`;
  const hrs = Math.round(diffMin / 60);
  return `${hrs} hr ago`;
}

/**
 * Displays the Hero AQI summary, 3 key pollutant tiles, best/peak highlights, and 24h dispersion curve.
 */
export const AqiCard = React.memo(function AqiCard({ aqi, onRefresh, refreshing }: AqiCardProps) {
  const ageText = formatAgeMinutes(aqi.timestamp);

  return (
    <section aria-label={`Live air quality for ${aqi.city}`} className="space-y-6">
      {aqi.isFallback && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-tile border border-border bg-warning-bg px-4 py-3 text-sm text-warning-text"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
            <div>
              <strong className="font-semibold">Labeled Fallback Air-Quality Data:</strong> Live
              Open-Meteo API was unreachable ({aqi.fallbackReason || "network timeout"}). Showing
              clearly labeled offline snapshot.
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={onRefresh}
            disabled={refreshing}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              strokeWidth={1.75}
            />
            Retry Live
          </Button>
        </div>
      )}

      {/* Signature Two-Column Split: Hero Card (~40%) | Key Pollutants Card (~60%) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[2fr_3fr]">
        <HeroAqiCard aqi={aqi} />

        <Card className="flex flex-col justify-between">
          <CardHeader
            title="Key Pollutants"
            subtitle="Real-time surface particulate and traffic gas concentrations"
          />

          {/* 3 Pollutant Stat Tiles */}
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatTile
              icon={<Wind className="h-4 w-4" strokeWidth={1.75} />}
              label="PM2.5 (Fine dust)"
              value={aqi.pm25}
              unit="µg/m³"
              helper="WHO annual guide: 5 µg/m³"
            />

            <StatTile
              icon={<CloudFog className="h-4 w-4" strokeWidth={1.75} />}
              label="PM10 (Coarse)"
              value={aqi.pm10}
              unit="µg/m³"
              helper="WHO annual guide: 15 µg/m³"
            />

            <StatTile
              icon={<Gauge className="h-4 w-4" strokeWidth={1.75} />}
              label="NO₂ (Traffic gas)"
              value={aqi.no2}
              unit="µg/m³"
              helper="WHO annual guide: 10 µg/m³"
            />
          </div>

          {/* 2 Highlight Tiles Side-by-Side */}
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <HighlightTile
              variant="best"
              icon={<Sun className="h-4 w-4" strokeWidth={1.75} />}
              label="Best Outdoor Window"
              value={`${aqi.bestWindow.startLabel}–${aqi.bestWindow.endLabel}`}
              helper={
                <span className="tabular-nums">
                  Avg AQI ~{aqi.bestWindow.avgAqi} ({aqi.bestWindow.avgPm25} µg/m³)
                </span>
              }
            />

            <HighlightTile
              variant="neutral"
              icon={<Clock className="h-4 w-4" strokeWidth={1.75} />}
              label="Peak Smog Hour"
              value={aqi.peakWindow.hourLabel}
              helper={
                <span className="tabular-nums">
                  Forecast AQI {aqi.peakWindow.aqi} ({aqi.peakWindow.pm25} µg/m³)
                </span>
              }
            />
          </div>
        </Card>
      </div>

      {/* Full-Width 24-Hour Dispersion Forecast Chart + Source/Timestamp Footer */}
      <HourlyAqiChart aqi={aqi} ageText={ageText} />
    </section>
  );
});
