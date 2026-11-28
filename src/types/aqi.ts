/**
 * Air quality telemetry and geolocation domain types.
 */

export interface CityResult {
  id: string;
  name: string;
  admin1?: string;
  country: string;
  lat: number;
  lon: number;
}

export interface HourlyAqiPoint {
  /** ISO local datetime string from Open-Meteo, e.g. "2026-11-27T14:00". */
  time: string;
  /** 24-hour clock label, e.g. "14:00". */
  hourLabel: string;
  aqiUS: number;
  pm25: number;
}

export type AqiTrend = "rising" | "falling" | "steady";

export type AqiSource = "open-meteo" | "waqi" | "mock-fallback";

export type AqiSeverity =
  | "good"
  | "moderate"
  | "sensitive"
  | "unhealthy"
  | "very-unhealthy"
  | "hazardous";

export interface AqiCategory {
  label: string;
  severity: AqiSeverity;
  summary: string;
}

export interface BestAqiWindow {
  startLabel: string;
  endLabel: string;
  avgAqi: number;
  avgPm25: number;
}

export interface PeakAqiWindow {
  hourLabel: string;
  aqi: number;
  pm25: number;
}

export interface AqiData {
  city: string;
  lat: number;
  lon: number;
  aqiUS: number;
  pm25: number;
  pm10: number;
  no2: number;
  ozone?: number;
  category: AqiCategory;
  /** ISO-8601 UTC timestamp of measurement. */
  timestamp: string;
  localTime?: string;
  /** ISO-8601 UTC timestamp when fetched. */
  fetchedAt: string;
  timezone: string;
  source: AqiSource;
  sourceLabel: string;
  isFallback: boolean;
  fallbackReason?: string;
  trend: AqiTrend;
  bestWindow: BestAqiWindow;
  peakWindow: PeakAqiWindow;
  hourly: HourlyAqiPoint[];
}

export interface FetchAirQualityOptions {
  forceMock?: boolean;
  fetchFn?: typeof fetch;
}

/**
 * Dependency-inversion port for air quality providers.
 */
export interface AirQualityProvider {
  readonly name: string;
  fetchAqi(lat: number, lon: number, city: string, options?: FetchAirQualityOptions): Promise<AqiData>;
}
