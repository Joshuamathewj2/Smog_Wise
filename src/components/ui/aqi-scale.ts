/**
 * Unified 6-tier US EPA AQI and PM2.5 color/label scale theme tokens.
 */

import { PM25_SEVERITY_THRESHOLDS } from "@/constants/aqi";
import type { AqiSeverity } from "@/types";

export type { AqiSeverity };

export interface AqiThemeToken {
  severity: AqiSeverity;
  label: string;
  shortLabel: string;
  rangeLabel: string;
  solidVar: string;
  tintVar: string;
  badgeBgVar: string;
  badgeTextVar: string;
}

export const AQI_TOKENS: Record<AqiSeverity, AqiThemeToken> = {
  good: {
    severity: "good",
    label: "Good",
    shortLabel: "Good",
    rangeLabel: "0–50",
    solidVar: "var(--aqi-good)",
    tintVar: "var(--aqi-good-tint)",
    badgeBgVar: "var(--aqi-good-badge-bg)",
    badgeTextVar: "var(--aqi-good-badge-text)",
  },
  moderate: {
    severity: "moderate",
    label: "Moderate",
    shortLabel: "Moderate",
    rangeLabel: "51–100",
    solidVar: "var(--aqi-moderate)",
    tintVar: "var(--aqi-moderate-tint)",
    badgeBgVar: "var(--aqi-moderate-badge-bg)",
    badgeTextVar: "var(--aqi-moderate-badge-text)",
  },
  sensitive: {
    severity: "sensitive",
    label: "Unhealthy for Sensitive Groups",
    shortLabel: "Sensitive",
    rangeLabel: "101–150",
    solidVar: "var(--aqi-sensitive)",
    tintVar: "var(--aqi-sensitive-tint)",
    badgeBgVar: "var(--aqi-sensitive-badge-bg)",
    badgeTextVar: "var(--aqi-sensitive-badge-text)",
  },
  unhealthy: {
    severity: "unhealthy",
    label: "Unhealthy",
    shortLabel: "Unhealthy",
    rangeLabel: "151–200",
    solidVar: "var(--aqi-unhealthy)",
    tintVar: "var(--aqi-unhealthy-tint)",
    badgeBgVar: "var(--aqi-unhealthy-badge-bg)",
    badgeTextVar: "var(--aqi-unhealthy-badge-text)",
  },
  "very-unhealthy": {
    severity: "very-unhealthy",
    label: "Very Unhealthy",
    shortLabel: "Very Unhealthy",
    rangeLabel: "201–300",
    solidVar: "var(--aqi-very-unhealthy)",
    tintVar: "var(--aqi-very-unhealthy-tint)",
    badgeBgVar: "var(--aqi-very-unhealthy-badge-bg)",
    badgeTextVar: "var(--aqi-very-unhealthy-badge-text)",
  },
  hazardous: {
    severity: "hazardous",
    label: "Hazardous",
    shortLabel: "Hazardous",
    rangeLabel: "301+",
    solidVar: "var(--aqi-hazardous)",
    tintVar: "var(--aqi-hazardous-tint)",
    badgeBgVar: "var(--aqi-hazardous-badge-bg)",
    badgeTextVar: "var(--aqi-hazardous-badge-text)",
  },
};

export const AQI_LEGEND_ORDER: AqiSeverity[] = [
  "good",
  "moderate",
  "sensitive",
  "unhealthy",
  "very-unhealthy",
  "hazardous",
];

export function severityFromUsAqi(aqiUS: number): AqiSeverity {
  if (aqiUS <= 50) return "good";
  if (aqiUS <= 100) return "moderate";
  if (aqiUS <= 150) return "sensitive";
  if (aqiUS <= 200) return "unhealthy";
  if (aqiUS <= 300) return "very-unhealthy";
  return "hazardous";
}

/**
 * Maps instantaneous PM2.5 (µg/m³) to US EPA 24h PM2.5 breakpoint severity
 * so hourly PM2.5 dispersion bars also use the unified 6-step AQI color scale.
 */
export function severityFromPm25(pm25: number): AqiSeverity {
  for (const tier of PM25_SEVERITY_THRESHOLDS) {
    if (pm25 <= tier.maxPm25) return tier.severity;
  }
  return "hazardous";
}

/**
 * Returns the visual theme token associated with an AQI severity tier.
 */
export function getAqiToken(severity: AqiSeverity): AqiThemeToken {
  return AQI_TOKENS[severity] ?? AQI_TOKENS.moderate;
}
