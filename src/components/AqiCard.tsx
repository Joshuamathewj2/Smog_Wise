"use client";

import {
  AlertTriangle,
  Clock,
  Database,
  Minus,
  RefreshCw,
  Sun,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { AqiData } from "@/lib/types";

interface AqiCardProps {
  aqi: AqiData;
  onRefresh: () => void;
  refreshing: boolean;
}

const SEVERITY_STYLES: Record<
  AqiData["category"]["severity"],
  { badge: string; ring: string; bar: string; panel: string }
> = {
  good: {
    badge: "bg-emerald-100 text-emerald-900 border-emerald-300",
    ring: "border-emerald-200",
    bar: "bg-emerald-600",
    panel: "bg-emerald-50/60",
  },
  moderate: {
    badge: "bg-amber-100 text-amber-950 border-amber-300",
    ring: "border-amber-200",
    bar: "bg-amber-500",
    panel: "bg-amber-50/50",
  },
  sensitive: {
    badge: "bg-orange-100 text-orange-950 border-orange-300",
    ring: "border-orange-200",
    bar: "bg-orange-500",
    panel: "bg-orange-50/50",
  },
  unhealthy: {
    badge: "bg-rose-100 text-rose-950 border-rose-300",
    ring: "border-rose-200",
    bar: "bg-rose-600",
    panel: "bg-rose-50/50",
  },
  "very-unhealthy": {
    badge: "bg-purple-100 text-purple-950 border-purple-300",
    ring: "border-purple-200",
    bar: "bg-purple-700",
    panel: "bg-purple-50/50",
  },
  hazardous: {
    badge: "bg-red-950 text-white border-red-900",
    ring: "border-red-300",
    bar: "bg-red-900",
    panel: "bg-red-50/60",
  },
};

function formatAgeMinutes(timestampIso: string): string {
  const diffMin = Math.max(0, Math.round((Date.now() - Date.parse(timestampIso)) / 60000));
  if (!Number.isFinite(diffMin)) return "recently";
  if (diffMin < 2) return "just now";
  if (diffMin < 60) return `${diffMin} min ago`;
  const hrs = Math.round(diffMin / 60);
  return `${hrs} hr ago`;
}

export function AqiCard({ aqi, onRefresh, refreshing }: AqiCardProps) {
  const style = SEVERITY_STYLES[aqi.category.severity];
  const maxHourlyPm25 = Math.max(35, ...aqi.hourly.map((h) => h.pm25));

  const TrendIcon =
    aqi.trend === "rising" ? TrendingUp : aqi.trend === "falling" ? TrendingDown : Minus;

  const trendText =
    aqi.trend === "rising"
      ? "Rising next 3 hrs"
      : aqi.trend === "falling"
        ? "Improving next 3 hrs"
        : "Steady next 3 hrs";

  return (
    <section
      aria-label={`Live air quality for ${aqi.city}`}
      className={`rounded-2xl border bg-white p-5 shadow-sm sm:p-6 ${style.ring}`}
    >
      {aqi.isFallback && (
        <div
          role="status"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            <span className="font-semibold">Labeled Fallback Air-Quality Data:</span> Live Open-Meteo
            API was unreachable ({aqi.fallbackReason || "network timeout"}). Showing clearly labeled
            offline snapshot.
          </div>
        </div>
      )}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">{aqi.city}</h2>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.badge}`}
            >
              {aqi.category.label}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              <TrendIcon className="h-3.5 w-3.5" />
              {trendText}
            </span>
          </div>
          <p className="max-w-xl text-sm text-slate-600">{aqi.category.summary}</p>
        </div>

        <div className="flex items-center gap-4">
          <div className={`rounded-2xl border px-4 py-2.5 text-right ${style.ring} ${style.panel}`}>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
              US AQI
            </div>
            <div className="font-mono text-4xl font-extrabold leading-none text-slate-950">
              {aqi.aqiUS}
            </div>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label="Refresh air quality data"
            className="rounded-xl border border-slate-200 p-2.5 text-slate-600 transition hover:border-emerald-700 hover:text-emerald-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Pollutant & Best Window Strip */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
          <div className="text-xs font-medium text-slate-500">PM2.5 (Fine dust)</div>
          <div className="mt-1 font-mono text-lg font-bold text-slate-900">
            {aqi.pm25} <span className="text-xs font-normal text-slate-500">µg/m³</span>
          </div>
          <div className="text-[11px] text-slate-500">WHO annual guide: 5 µg/m³</div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
          <div className="text-xs font-medium text-slate-500">PM10 / NO₂</div>
          <div className="mt-1 font-mono text-lg font-bold text-slate-900">
            {aqi.pm10} <span className="text-xs font-normal text-slate-400">/</span> {aqi.no2}
          </div>
          <div className="text-[11px] text-slate-500">µg/m³ coarse / traffic gas</div>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
          <div className="flex items-center gap-1 text-xs font-semibold text-emerald-900">
            <Sun className="h-3.5 w-3.5" />
            Best Outdoor Window
          </div>
          <div className="mt-1 font-mono text-lg font-bold text-emerald-950">
            {aqi.bestWindow.startLabel}–{aqi.bestWindow.endLabel}
          </div>
          <div className="text-[11px] text-emerald-800">
            Avg AQI ~{aqi.bestWindow.avgAqi} ({aqi.bestWindow.avgPm25} µg/m³)
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
          <div className="text-xs font-medium text-slate-500">Peak Smog Hour</div>
          <div className="mt-1 font-mono text-lg font-bold text-slate-900">
            {aqi.peakWindow.hourLabel}
          </div>
          <div className="text-[11px] text-slate-600">
            Forecast AQI {aqi.peakWindow.aqi}
          </div>
        </div>
      </div>

      {/* 24-hour Hourly Forecast Strip (Instantaneous PM2.5) */}
      {aqi.hourly.length > 0 && (
        <div className="mt-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-1 text-xs text-slate-600">
            <span className="font-semibold text-slate-700">
              Today&apos;s Hourly PM2.5 Dispersion Curve (µg/m³)
            </span>
            <span>
              Green = safest daytime PM2.5 window ({aqi.bestWindow.startLabel}–
              {aqi.bestWindow.endLabel}, ~{aqi.bestWindow.avgPm25} µg/m³)
            </span>
          </div>
          <div
            className="flex h-20 items-end gap-1 rounded-xl border border-slate-200/80 bg-slate-50/60 px-2.5 pb-2 pt-3"
            role="img"
            aria-label={`Hourly PM2.5 chart for ${aqi.city}, lowest around ${aqi.bestWindow.startLabel} at ${aqi.bestWindow.avgPm25} ug/m3, peaking around ${aqi.peakWindow.hourLabel} at ${aqi.peakWindow.pm25} ug/m3`}
          >
            {aqi.hourly.slice(0, 24).map((point) => {
              const pct = Math.max(10, Math.round((point.pm25 / maxHourlyPm25) * 100));
              const isBest =
                point.hourLabel === aqi.bestWindow.startLabel ||
                (Number.parseInt(point.hourLabel, 10) ===
                  Number.parseInt(aqi.bestWindow.startLabel, 10) + 1);
              const isPeak = point.hourLabel === aqi.peakWindow.hourLabel;
              const barColor = isBest
                ? "bg-emerald-600"
                : isPeak
                  ? "bg-rose-700"
                  : point.pm25 > 150
                    ? "bg-purple-500/80"
                    : point.pm25 > 55
                      ? "bg-orange-400"
                      : "bg-slate-400";
              return (
                <div
                  key={point.time}
                  title={`${point.hourLabel} — PM2.5 ${point.pm25} µg/m³ (US AQI ${point.aqiUS})`}
                  className="group relative flex h-full flex-1 flex-col items-center justify-end"
                >
                  <div
                    style={{ height: `${pct}%` }}
                    className={`w-full rounded-t-sm transition-all group-hover:opacity-80 ${barColor}`}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
            <span>{aqi.hourly[0]?.hourLabel}</span>
            <span>{aqi.hourly[Math.floor(aqi.hourly.length / 3)]?.hourLabel}</span>
            <span>{aqi.hourly[Math.floor((aqi.hourly.length * 2) / 3)]?.hourLabel}</span>
            <span>{aqi.hourly[aqi.hourly.length - 1]?.hourLabel}</span>
          </div>
        </div>
      )}

      {/* Mandatory Data Source & Timestamp Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <Database className="h-3.5 w-3.5 text-emerald-700" />
          <strong>Source:</strong> {aqi.sourceLabel}
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono">
          <Clock className="h-3.5 w-3.5 text-slate-500" />
          Measured: {aqi.timestamp} ({formatAgeMinutes(aqi.timestamp)}) · TZ {aqi.timezone}
        </span>
      </div>
    </section>
  );
}
