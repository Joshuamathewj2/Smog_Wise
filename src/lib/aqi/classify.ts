/**
 * Pure air quality classification, trend detection, and daytime dispersion window analysis.
 */

import {
  AQI_TREND_DELTA_THRESHOLD,
  DAYTIME_WINDOW_END_HOUR,
  DAYTIME_WINDOW_START_HOUR,
  HAZARDOUS_AQI_CATEGORY,
  US_AQI_CATEGORIES,
} from "@/constants/aqi";
import type { AqiCategory, AqiTrend, BestAqiWindow, HourlyAqiPoint, PeakAqiWindow } from "@/types";

/**
 * Maps a numeric US EPA AQI score to its official label, severity tier, and guidance summary.
 */
export function classifyUsAqi(aqiUS: number): AqiCategory {
  for (const tier of US_AQI_CATEGORIES) {
    if (aqiUS <= tier.maxUsAqi) {
      return tier.category;
    }
  }
  return HAZARDOUS_AQI_CATEGORY;
}

/**
 * Extracts a 24-hour clock string ("HH:MM") from an ISO local timestamp.
 */
export function extractHourLabel(isoLocal: string): string {
  const match = isoLocal.match(/T(\d{2}:\d{2})/);
  return match ? match[1] : isoLocal.slice(-5);
}

/**
 * Parses the hour component (0-23) from an "HH:MM" clock label.
 */
export function extractHourNumber(hourLabel: string): number {
  const n = Number.parseInt(hourLabel.slice(0, 2), 10);
  return Number.isFinite(n) ? n : 12;
}

/**
 * Determines whether AQI is rising, falling, or steady over the next 3 forecast hours.
 */
export function computeTrend(
  currentAqi: number,
  hourly: HourlyAqiPoint[],
  currentLocalTime?: string
): AqiTrend {
  if (hourly.length < 3) return "steady";

  let startIdx = 0;
  if (currentLocalTime) {
    const currentHourPrefix = currentLocalTime.slice(0, 13);
    const found = hourly.findIndex((h) => h.time.startsWith(currentHourPrefix));
    if (found >= 0) startIdx = found;
  }

  const upcoming = hourly.slice(startIdx + 1, startIdx + 4);
  if (upcoming.length === 0) return "steady";

  const avgUpcoming = upcoming.reduce((sum, item) => sum + item.aqiUS, 0) / upcoming.length;
  const delta = avgUpcoming - currentAqi;
  if (delta >= AQI_TREND_DELTA_THRESHOLD) return "rising";
  if (delta <= -AQI_TREND_DELTA_THRESHOLD) return "falling";
  return "steady";
}

/**
 * Identifies today's cleanest daytime 2-hour window by instantaneous hourly PM2.5
 * (avoiding 24h lagged NowCast bias) and the single worst peak smog hour.
 */
export function computeWindows(
  hourly: HourlyAqiPoint[],
  fallbackAqi: number,
  fallbackPm25: number
): { bestWindow: BestAqiWindow; peakWindow: PeakAqiWindow } {
  if (hourly.length === 0) {
    return {
      bestWindow: {
        startLabel: "12:00",
        endLabel: "14:00",
        avgAqi: Math.round(fallbackAqi),
        avgPm25: Number(fallbackPm25.toFixed(1)),
      },
      peakWindow: {
        hourLabel: "20:00",
        aqi: Math.round(fallbackAqi),
        pm25: Number(fallbackPm25.toFixed(1)),
      },
    };
  }

  const daytime = hourly.filter((h) => {
    const hr = extractHourNumber(h.hourLabel);
    return hr >= DAYTIME_WINDOW_START_HOUR && hr <= DAYTIME_WINDOW_END_HOUR;
  });
  const candidates = daytime.length >= 2 ? daytime : hourly;

  let bestStart = candidates[0];
  let bestEnd = candidates[Math.min(1, candidates.length - 1)];
  let minPairPm25 = Number.POSITIVE_INFINITY;

  for (let i = 0; i < candidates.length - 1; i++) {
    const a = candidates[i];
    const b = candidates[i + 1];
    const pairPm25 = (a.pm25 + b.pm25) / 2;
    if (pairPm25 < minPairPm25) {
      minPairPm25 = pairPm25;
      bestStart = a;
      bestEnd = b;
    }
  }

  const endHourNum = (extractHourNumber(bestEnd.hourLabel) + 1) % 24;
  const endLabel = `${String(endHourNum).padStart(2, "0")}:00`;

  let peak = hourly[0];
  for (const h of hourly) {
    if (h.pm25 > peak.pm25) peak = h;
  }

  return {
    bestWindow: {
      startLabel: bestStart.hourLabel,
      endLabel,
      avgAqi: Math.round((bestStart.aqiUS + bestEnd.aqiUS) / 2),
      avgPm25: Number(((bestStart.pm25 + bestEnd.pm25) / 2).toFixed(1)),
    },
    peakWindow: {
      hourLabel: peak.hourLabel,
      aqi: Math.round(peak.aqiUS),
      pm25: Number(peak.pm25.toFixed(1)),
    },
  };
}
