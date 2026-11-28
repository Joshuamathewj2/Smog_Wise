/**
 * Air quality classification thresholds, timeouts, and preset benchmark cities.
 */

import type { AqiCategory, AqiSeverity, CityResult } from "@/types";

export interface AqiCategoryThreshold {
  readonly maxUsAqi: number;
  readonly category: AqiCategory;
}

/**
 * Official US EPA Air Quality Index (AQI) category breakpoints and action summaries.
 */
export const US_AQI_CATEGORIES: readonly AqiCategoryThreshold[] = [
  {
    maxUsAqi: 50,
    category: {
      label: "Good",
      severity: "good",
      summary: "Air quality is satisfactory with minimal pollution risk.",
    },
  },
  {
    maxUsAqi: 100,
    category: {
      label: "Moderate",
      severity: "moderate",
      summary:
        "Acceptable air quality; unusually sensitive individuals should monitor symptoms.",
    },
  },
  {
    maxUsAqi: 150,
    category: {
      label: "Unhealthy for Sensitive Groups",
      severity: "sensitive",
      summary:
        "Children, elderly, and people with respiratory conditions should limit prolonged outdoor exertion.",
    },
  },
  {
    maxUsAqi: 200,
    category: {
      label: "Unhealthy",
      severity: "unhealthy",
      summary:
        "Everyone may begin to feel effects; shift vigorous outdoor play to cleaner daytime hours.",
    },
  },
  {
    maxUsAqi: 300,
    category: {
      label: "Very Unhealthy",
      severity: "very-unhealthy",
      summary:
        "Health alert: keep outdoor windows brief, wear fitted N95/KF94 masks outdoors, and filter indoor air.",
    },
  },
];

export const HAZARDOUS_AQI_CATEGORY: AqiCategory = {
  label: "Hazardous",
  severity: "hazardous",
  summary:
    "Severe smog episode: avoid unmasked outdoor exposure, keep children indoors, and seal drafty rooms.",
};

/**
 * US EPA 24-hour PM2.5 breakpoint thresholds (µg/m³) mapped to severity tiers.
 */
export const PM25_SEVERITY_THRESHOLDS: readonly { maxPm25: number; severity: AqiSeverity }[] = [
  { maxPm25: 12.0, severity: "good" },
  { maxPm25: 35.4, severity: "moderate" },
  { maxPm25: 55.4, severity: "sensitive" },
  { maxPm25: 150.4, severity: "unhealthy" },
  { maxPm25: 250.4, severity: "very-unhealthy" },
];

export const AQI_TREND_DELTA_THRESHOLD = 12;
export const DAYTIME_WINDOW_START_HOUR = 7;
export const DAYTIME_WINDOW_END_HOUR = 19;
export const OPEN_METEO_TIMEOUT_MS = 8000;
export const WAQI_TIMEOUT_MS = 7000;
export const GEOCODE_TIMEOUT_MS = 7000;
export const NOMINATIM_TIMEOUT_MS = 6000;
export const SEVERE_AQI_ALERT_THRESHOLD = 200;

export const OPEN_METEO_AQI_ENDPOINT = "https://air-quality-api.open-meteo.com/v1/air-quality";
export const OPEN_METEO_GEOCODE_ENDPOINT = "https://geocoding-api.open-meteo.com/v1/search";
export const NOMINATIM_REVERSE_ENDPOINT = "https://nominatim.openstreetmap.org/reverse";

/**
 * Curated global smog benchmark cities for instant switching and comparison.
 */
export const PRESET_SMOG_CITIES: CityResult[] = [
  { id: "delhi", name: "Delhi", admin1: "Delhi", country: "India", lat: 28.6139, lon: 77.209 },
  {
    id: "gurugram",
    name: "Gurugram",
    admin1: "Haryana",
    country: "India",
    lat: 28.4595,
    lon: 77.0266,
  },
  { id: "lahore", name: "Lahore", admin1: "Punjab", country: "Pakistan", lat: 31.5204, lon: 74.3587 },
  { id: "beijing", name: "Beijing", admin1: "Beijing", country: "China", lat: 39.9042, lon: 116.4074 },
  { id: "milan", name: "Milan", admin1: "Lombardy", country: "Italy", lat: 45.4642, lon: 9.19 },
  {
    id: "london",
    name: "London",
    admin1: "England",
    country: "United Kingdom",
    lat: 51.5074,
    lon: -0.1278,
  },
];

export const DEFAULT_CITY: CityResult = PRESET_SMOG_CITIES[0];
