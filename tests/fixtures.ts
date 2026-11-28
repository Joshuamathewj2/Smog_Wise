import type { AqiData, DailyPlan, HourlyAqiPoint, LifestyleProfile } from "@/types";
import { hydrateCompactPlanFromLlm } from "@/lib/plan";

export const TEST_HOURLY: HourlyAqiPoint[] = [
  { time: "2026-11-28T07:00", hourLabel: "07:00", aqiUS: 235, pm25: 195.0 },
  { time: "2026-11-28T10:00", hourLabel: "10:00", aqiUS: 215, pm25: 155.0 },
  { time: "2026-11-28T14:00", hourLabel: "14:00", aqiUS: 168, pm25: 88.0 },
  { time: "2026-11-28T15:00", hourLabel: "15:00", aqiUS: 170, pm25: 90.0 },
  { time: "2026-11-28T16:00", hourLabel: "16:00", aqiUS: 190, pm25: 120.0 },
  { time: "2026-11-28T20:00", hourLabel: "20:00", aqiUS: 260, pm25: 240.0 },
  { time: "2026-11-28T22:00", hourLabel: "22:00", aqiUS: 315, pm25: 290.0 },
];

export const TEST_PROFILE: LifestyleProfile = {
  city: "Delhi",
  country: "India",
  lat: 28.6139,
  lon: 77.209,
  household: {
    adults: 2,
    kids: 1,
    kidAges: "6",
    elderly: false,
    respiratory: true,
  },
  commute: {
    mode: "car",
    oneWayKm: 12,
  },
  home: {
    type: "apartment",
    windows: "drafty",
    purifier: false,
  },
  budget: "medium",
};

export const TEST_AQI_SEVERE: AqiData = {
  city: "Delhi",
  lat: 28.6139,
  lon: 77.209,
  aqiUS: 315,
  pm25: 260,
  pm10: 295,
  no2: 118,
  ozone: 42,
  category: {
    label: "Hazardous",
    severity: "hazardous",
    summary: "Severe smog episode: avoid unmasked outdoor exposure.",
  },
  timestamp: "2026-11-28T03:00:00.000Z",
  localTime: "2026-11-28T08:30",
  fetchedAt: "2026-11-28T03:05:00.000Z",
  timezone: "Asia/Kolkata",
  source: "open-meteo",
  sourceLabel: "Open-Meteo Air Quality API (CAMS/Global)",
  isFallback: false,
  trend: "rising",
  bestWindow: { startLabel: "14:00", endLabel: "16:00", avgAqi: 169, avgPm25: 89.0 },
  peakWindow: { hourLabel: "22:00", aqi: 315, pm25: 290.0 },
  hourly: TEST_HOURLY,
};

export const TEST_AQI_GOOD: AqiData = {
  ...TEST_AQI_SEVERE,
  city: "London",
  aqiUS: 32,
  pm25: 7.5,
  pm10: 14.2,
  no2: 12.1,
  trend: "falling",
  category: {
    label: "Good",
    severity: "good",
    summary: "Air quality is satisfactory with minimal pollution risk.",
  },
  bestWindow: { startLabel: "14:00", endLabel: "16:00", avgAqi: 28, avgPm25: 6.5 },
  peakWindow: { hourLabel: "20:00", aqi: 40, pm25: 9.8 },
};

export function createTestPlan(aqi: AqiData = TEST_AQI_SEVERE): DailyPlan {
  return hydrateCompactPlanFromLlm({
    compact: {
      summary: `${aqi.city} US AQI ${aqi.aqiUS} requires brief outdoor trips during 14:00-16:00.`,
      outdoor: "Keep kids indoors after dusk and wear fitted N95 masks during 14:00-16:00.",
      indoor: "Run a DIY box-fan MERV-13 filter tonight and seal drafty apartment windows.",
      swapNote: "Taking the metro instead of driving lowers corridor smog exposure.",
    },
    profile: TEST_PROFILE,
    aqi,
    provider: "gemini",
    model: "gemini-3.1-flash-lite",
    repairRetried: false,
    latencyMs: 1400,
  });
}
