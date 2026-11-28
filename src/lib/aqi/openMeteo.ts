/**
 * Open-Meteo primary air-quality fetcher and clearly labeled offline fallback snapshot builder.
 */

import mockAqiRaw from "@/data/mock-aqi.json";
import { OPEN_METEO_AQI_ENDPOINT, OPEN_METEO_TIMEOUT_MS } from "@/constants/aqi";
import type { AirQualityProvider, AqiData, FetchAirQualityOptions, HourlyAqiPoint } from "@/types";
import { classifyUsAqi, computeTrend, computeWindows, extractHourLabel } from "./classify";
import { fetchWaqiBackup } from "./waqiBackup";

interface OpenMeteoPayload {
  utc_offset_seconds?: number;
  timezone?: string;
  current?: {
    time: string;
    us_aqi?: number;
    pm2_5?: number;
    pm10?: number;
    nitrogen_dioxide?: number;
    ozone?: number;
  };
  hourly?: {
    time?: string[];
    us_aqi?: number[];
    pm2_5?: number[];
  };
}

/**
 * Builds a clearly labeled offline fallback AQI snapshot when upstream feeds fail.
 */
export function buildMockAqi(city: string, lat: number, lon: number, reason: string): AqiData {
  const nowIso = new Date().toISOString();
  const hourly: HourlyAqiPoint[] = mockAqiRaw.hourly;
  const { bestWindow, peakWindow } = computeWindows(hourly, mockAqiRaw.aqiUS, mockAqiRaw.pm25);

  return {
    city: city || mockAqiRaw.city,
    lat,
    lon,
    aqiUS: mockAqiRaw.aqiUS,
    pm25: mockAqiRaw.pm25,
    pm10: mockAqiRaw.pm10,
    no2: mockAqiRaw.no2,
    ozone: mockAqiRaw.ozone,
    category: classifyUsAqi(mockAqiRaw.aqiUS),
    timestamp: mockAqiRaw.timestamp,
    localTime: mockAqiRaw.localTime,
    fetchedAt: nowIso,
    timezone: mockAqiRaw.timezone,
    source: "mock-fallback",
    sourceLabel: "Labeled Offline Fallback (Open-Meteo unavailable)",
    isFallback: true,
    fallbackReason: reason,
    trend: "rising",
    bestWindow,
    peakWindow,
    hourly,
  };
}

function parseOpenMeteoHourly(data: OpenMeteoPayload, fallbackAqi: number, fallbackPm25: number): HourlyAqiPoint[] {
  const times = Array.isArray(data.hourly?.time) ? data.hourly.time : [];
  const hourlyAqi = Array.isArray(data.hourly?.us_aqi) ? data.hourly.us_aqi : [];
  const hourlyPm25 = Array.isArray(data.hourly?.pm2_5) ? data.hourly.pm2_5 : [];

  return times
    .map((t, idx) => ({
      time: t,
      hourLabel: extractHourLabel(t),
      aqiUS: Math.round(Number(hourlyAqi[idx] ?? fallbackAqi)),
      pm25: Number(Number(hourlyPm25[idx] ?? fallbackPm25).toFixed(1)),
    }))
    .filter((p) => Number.isFinite(p.aqiUS));
}

function mapOpenMeteoToAqiData(data: OpenMeteoPayload, lat: number, lon: number, city: string): AqiData {
  const cur = data.current;
  if (!cur || typeof cur.us_aqi !== "number") {
    throw new Error("Open-Meteo response missing current us_aqi");
  }

  const utcOffsetSeconds = Number(data.utc_offset_seconds ?? 0);
  const localTimeStr = cur.time;
  const localAsUtcMs = Date.parse(`${localTimeStr}:00Z`);
  const trueUtcIso = Number.isFinite(localAsUtcMs)
    ? new Date(localAsUtcMs - utcOffsetSeconds * 1000).toISOString()
    : new Date().toISOString();

  const aqiUS = Math.round(cur.us_aqi);
  const pm25 = Number(Number(cur.pm2_5 ?? 0).toFixed(1));
  const pm10 = Number(Number(cur.pm10 ?? 0).toFixed(1));
  const no2 = Number(Number(cur.nitrogen_dioxide ?? 0).toFixed(1));
  const ozone = typeof cur.ozone === "number" ? Number(cur.ozone.toFixed(1)) : undefined;
  const hourly = parseOpenMeteoHourly(data, cur.us_aqi, pm25);

  const trend = computeTrend(aqiUS, hourly, localTimeStr);
  const { bestWindow, peakWindow } = computeWindows(hourly, aqiUS, pm25);

  return {
    city,
    lat,
    lon,
    aqiUS,
    pm25,
    pm10,
    no2,
    ozone,
    category: classifyUsAqi(aqiUS),
    timestamp: trueUtcIso,
    localTime: localTimeStr,
    fetchedAt: new Date().toISOString(),
    timezone: data.timezone || "UTC",
    source: "open-meteo",
    sourceLabel: "Open-Meteo Air Quality API (CAMS/Global)",
    isFallback: false,
    trend,
    bestWindow,
    peakWindow,
    hourly,
  };
}

/**
 * Fetches live hyperlocal AQI from Open-Meteo, falling back to WAQI or a labeled offline snapshot.
 */
export async function fetchAirQuality(
  lat: number,
  lon: number,
  city = "Selected Location",
  options?: FetchAirQualityOptions
): Promise<AqiData> {
  if (options?.forceMock) {
    return buildMockAqi(city, lat, lon, "Simulated outage fallback requested");
  }

  const fetchFn = options?.fetchFn ?? fetch;
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: "us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone",
    hourly: "us_aqi,pm2_5",
    forecast_days: "1",
    timezone: "auto",
  });
  const url = `${OPEN_METEO_AQI_ENDPOINT}?${params.toString()}`;

  try {
    const res = await fetchFn(url, {
      signal: AbortSignal.timeout(OPEN_METEO_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`Open-Meteo HTTP ${res.status}`);
    }
    const data = (await res.json()) as OpenMeteoPayload;
    return mapOpenMeteoToAqiData(data, lat, lon, city);
  } catch (err) {
    const reason = err instanceof Error ? err.message : "Open-Meteo request failed";
    try {
      const waqi = await fetchWaqiBackup(lat, lon, city, fetchFn);
      if (waqi) return waqi;
    } catch {
      // fall through to clearly labeled offline snapshot
    }
    return buildMockAqi(city, lat, lon, reason);
  }
}

/**
 * Default Open-Meteo AirQualityProvider implementation for dependency injection.
 */
export const openMeteoAqiProvider: AirQualityProvider = {
  name: "open-meteo",
  fetchAqi: fetchAirQuality,
};

/**
 * Liskov-substitutable offline fallback AirQualityProvider implementation.
 */
export const fallbackAqiProvider: AirQualityProvider = {
  name: "mock-fallback",
  async fetchAqi(lat: number, lon: number, city = "Selected Location"): Promise<AqiData> {
    return buildMockAqi(city, lat, lon, "Deterministic offline fallback provider");
  },
};

/**
 * Composes an ordered chain of AirQualityProvider adapters with automatic failover (LSP + DIP).
 */
export function createResilientAqiProvider(
  providers: readonly AirQualityProvider[]
): AirQualityProvider {
  return {
    name: "resilient-chain",
    async fetchAqi(lat, lon, city = "Selected Location", options): Promise<AqiData> {
      for (const provider of providers) {
        try {
          return await provider.fetchAqi(lat, lon, city, options);
        } catch {
          // Try next substitutable provider in chain
        }
      }
      return buildMockAqi(city, lat, lon, "All configured AQI providers failed");
    },
  };
}
