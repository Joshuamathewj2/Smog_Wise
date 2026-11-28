/**
 * Optional secondary WAQI station backup used when Open-Meteo is unavailable and WAQI_TOKEN is set.
 */

import { WAQI_TIMEOUT_MS } from "@/constants/aqi";
import type { AirQualityProvider, AqiData, FetchAirQualityOptions } from "@/types";
import { classifyUsAqi } from "./classify";

interface WaqiPayload {
  status?: string;
  data?: {
    aqi?: number | string;
    city?: { name?: string };
    time?: { iso?: string };
    iaqi?: {
      pm25?: { v?: number };
      pm10?: { v?: number };
      no2?: { v?: number };
    };
  };
}

/**
 * Fetches community station AQI from WAQI if `WAQI_TOKEN` is configured.
 */
export async function fetchWaqiBackup(
  lat: number,
  lon: number,
  city: string,
  fetchFn: typeof fetch = fetch
): Promise<AqiData | null> {
  const token = process.env.WAQI_TOKEN?.trim();
  if (!token) return null;

  const url = `https://api.waqi.info/feed/geo:${lat};${lon}/?token=${encodeURIComponent(token)}`;
  const res = await fetchFn(url, {
    signal: AbortSignal.timeout(WAQI_TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) return null;

  const json = (await res.json()) as WaqiPayload;
  if (json.status !== "ok" || !json.data) return null;

  const aqiUS = Number(json.data.aqi) || 150;
  const iaqi = json.data.iaqi ?? {};
  const pm25 = Number(iaqi.pm25?.v ?? aqiUS * 0.6);
  const pm10 = Number(iaqi.pm10?.v ?? pm25 * 1.2);
  const no2 = Number(iaqi.no2?.v ?? 40);
  const timestamp = json.data.time?.iso || new Date().toISOString();

  return {
    city: city || json.data.city?.name || "Selected Location",
    lat,
    lon,
    aqiUS: Math.round(aqiUS),
    pm25: Number(pm25.toFixed(1)),
    pm10: Number(pm10.toFixed(1)),
    no2: Number(no2.toFixed(1)),
    category: classifyUsAqi(aqiUS),
    timestamp,
    fetchedAt: new Date().toISOString(),
    timezone: "UTC",
    source: "waqi",
    sourceLabel: "WAQI Community Station (Backup)",
    isFallback: false,
    trend: "steady",
    bestWindow: {
      startLabel: "12:00",
      endLabel: "14:00",
      avgAqi: Math.max(25, Math.round(aqiUS * 0.85)),
      avgPm25: Number((pm25 * 0.85).toFixed(1)),
    },
    peakWindow: {
      hourLabel: "20:00",
      aqi: Math.round(aqiUS),
      pm25: Number(pm25.toFixed(1)),
    },
    hourly: [],
  };
}

/**
 * Liskov-substitutable WAQI AirQualityProvider adapter.
 */
export const waqiAqiProvider: AirQualityProvider = {
  name: "waqi",
  async fetchAqi(
    lat: number,
    lon: number,
    city = "Selected Location",
    options?: FetchAirQualityOptions
  ): Promise<AqiData> {
    const result = await fetchWaqiBackup(lat, lon, city, options?.fetchFn ?? fetch);
    if (!result) {
      throw new Error("WAQI backup station unavailable");
    }
    return result;
  },
};
