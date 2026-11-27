import mockAqiRaw from "@/data/mock-aqi.json";
import type { AqiData, AqiTrend, CityResult, HourlyAqiPoint } from "./types";

export function classifyUsAqi(aqiUS: number): AqiData["category"] {
  if (aqiUS <= 50) {
    return {
      label: "Good",
      severity: "good",
      summary: "Air quality is satisfactory with minimal pollution risk.",
    };
  }
  if (aqiUS <= 100) {
    return {
      label: "Moderate",
      severity: "moderate",
      summary: "Acceptable air quality; unusually sensitive individuals should monitor symptoms.",
    };
  }
  if (aqiUS <= 150) {
    return {
      label: "Unhealthy for Sensitive Groups",
      severity: "sensitive",
      summary: "Children, elderly, and people with respiratory conditions should limit prolonged outdoor exertion.",
    };
  }
  if (aqiUS <= 200) {
    return {
      label: "Unhealthy",
      severity: "unhealthy",
      summary: "Everyone may begin to feel effects; shift vigorous outdoor play to cleaner daytime hours.",
    };
  }
  if (aqiUS <= 300) {
    return {
      label: "Very Unhealthy",
      severity: "very-unhealthy",
      summary: "Health alert: keep outdoor windows brief, wear fitted N95/KF94 masks outdoors, and filter indoor air.",
    };
  }
  return {
    label: "Hazardous",
    severity: "hazardous",
    summary: "Severe smog episode: avoid unmasked outdoor exposure, keep children indoors, and seal drafty rooms.",
  };
}

function extractHourLabel(isoLocal: string): string {
  const match = isoLocal.match(/T(\d{2}:\d{2})/);
  return match ? match[1] : isoLocal.slice(-5);
}

function extractHourNumber(hourLabel: string): number {
  const n = Number.parseInt(hourLabel.slice(0, 2), 10);
  return Number.isFinite(n) ? n : 12;
}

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

  const avgUpcoming =
    upcoming.reduce((sum, item) => sum + item.aqiUS, 0) / upcoming.length;
  const delta = avgUpcoming - currentAqi;
  if (delta >= 12) return "rising";
  if (delta <= -12) return "falling";
  return "steady";
}

export function computeWindows(
  hourly: HourlyAqiPoint[],
  fallbackAqi: number,
  fallbackPm25: number
): { bestWindow: AqiData["bestWindow"]; peakWindow: AqiData["peakWindow"] } {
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

  // Prefer daytime hours (07:00 - 19:00) for family outdoor activities
  const daytime = hourly.filter((h) => {
    const hr = extractHourNumber(h.hourLabel);
    return hr >= 7 && hr <= 19;
  });
  const candidates = daytime.length >= 2 ? daytime : hourly;

  let bestStart = candidates[0];
  let bestEnd = candidates[Math.min(1, candidates.length - 1)];
  let minPairPm25 = Number.POSITIVE_INFINITY;

  // Optimize outdoor window by instantaneous hourly PM2.5 (ug/m3) rather than
  // Open-Meteo's 24-hour rolling US AQI NowCast, which lags morning vs afternoon inversions.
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

function buildMockAqi(city: string, lat: number, lon: number, reason: string): AqiData {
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

async function fetchWaqiBackup(
  lat: number,
  lon: number,
  city: string
): Promise<AqiData | null> {
  const token = process.env.WAQI_TOKEN?.trim();
  if (!token) return null;

  const url = `https://api.waqi.info/feed/geo:${lat};${lon}/?token=${encodeURIComponent(token)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(7000), cache: "no-store" });
  if (!res.ok) return null;
  const json = await res.json();
  if (json.status !== "ok" || !json.data) return null;

  const aqiUS = Number(json.data.aqi) || 150;
  const iaqi = json.data.iaqi || {};
  const pm25 = Number(iaqi.pm25?.v ?? aqiUS * 0.6);
  const pm10 = Number(iaqi.pm10?.v ?? pm25 * 1.2);
  const no2 = Number(iaqi.no2?.v ?? 40);
  const timestamp = json.data.time?.iso || new Date().toISOString();
  const fetchedAt = new Date().toISOString();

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
    fetchedAt,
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

export async function fetchAirQuality(
  lat: number,
  lon: number,
  city = "Selected Location",
  options?: { forceMock?: boolean }
): Promise<AqiData> {
  if (options?.forceMock) {
    return buildMockAqi(city, lat, lon, "Simulated outage fallback requested");
  }

  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: "us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone",
    hourly: "us_aqi,pm2_5",
    forecast_days: "1",
    timezone: "auto",
  });
  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?${params.toString()}`;

  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`Open-Meteo HTTP ${res.status}`);
    }

    const data = await res.json();
    const cur = data?.current;
    if (!cur || typeof cur.us_aqi !== "number") {
      throw new Error("Open-Meteo response missing current us_aqi");
    }

    const utcOffsetSeconds = Number(data.utc_offset_seconds ?? 0);
    // Convert Open-Meteo local time string (e.g. "2026-11-27T20:00") to exact UTC ISO timestamp
    const localTimeStr: string = cur.time;
    const localAsUtcMs = Date.parse(`${localTimeStr}:00Z`);
    const trueUtcIso = Number.isFinite(localAsUtcMs)
      ? new Date(localAsUtcMs - utcOffsetSeconds * 1000).toISOString()
      : new Date().toISOString();

    const times: string[] = Array.isArray(data.hourly?.time) ? data.hourly.time : [];
    const hourlyAqi: number[] = Array.isArray(data.hourly?.us_aqi) ? data.hourly.us_aqi : [];
    const hourlyPm25: number[] = Array.isArray(data.hourly?.pm2_5) ? data.hourly.pm2_5 : [];

    const hourly: HourlyAqiPoint[] = times
      .map((t, idx) => ({
        time: t,
        hourLabel: extractHourLabel(t),
        aqiUS: Math.round(Number(hourlyAqi[idx] ?? cur.us_aqi)),
        pm25: Number(Number(hourlyPm25[idx] ?? cur.pm2_5 ?? 0).toFixed(1)),
      }))
      .filter((p) => Number.isFinite(p.aqiUS));

    const aqiUS = Math.round(cur.us_aqi);
    const pm25 = Number(Number(cur.pm2_5 ?? 0).toFixed(1));
    const pm10 = Number(Number(cur.pm10 ?? 0).toFixed(1));
    const no2 = Number(Number(cur.nitrogen_dioxide ?? 0).toFixed(1));
    const ozone = typeof cur.ozone === "number" ? Number(cur.ozone.toFixed(1)) : undefined;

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
  } catch (err) {
    const reason = err instanceof Error ? err.message : "Open-Meteo request failed";
    try {
      const waqi = await fetchWaqiBackup(lat, lon, city);
      if (waqi) return waqi;
    } catch {
      // fall through to clearly labeled mock snapshot
    }
    return buildMockAqi(city, lat, lon, reason);
  }
}

export async function searchCities(query: string): Promise<CityResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const params = new URLSearchParams({
    name: q,
    count: "6",
    language: "en",
    format: "json",
  });
  const url = `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`;

  const res = await fetch(url, {
    signal: AbortSignal.timeout(7000),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Open-Meteo Geocoding HTTP ${res.status}`);
  }
  const data = await res.json();
  const results = Array.isArray(data?.results) ? data.results : [];

  return results.map(
    (item: {
      id?: number;
      name: string;
      admin1?: string;
      country?: string;
      latitude: number;
      longitude: number;
    }) => ({
      id: String(item.id ?? `${item.latitude},${item.longitude}`),
      name: item.name,
      admin1: item.admin1,
      country: item.country || "",
      lat: Number(item.latitude),
      lon: Number(item.longitude),
    })
  );
}

export async function reverseGeocode(lat: number, lon: number): Promise<CityResult> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10`;
    const res = await fetch(url, {
      headers: { "User-Agent": "SmogWise-Hackathon-App/1.0" },
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (res.ok) {
      const json = await res.json();
      const addr = json?.address || {};
      const cityName =
        addr.city || addr.town || addr.suburb || addr.state_district || addr.state || "Current Location";
      return {
        id: `${lat.toFixed(3)},${lon.toFixed(3)}`,
        name: cityName,
        admin1: addr.state,
        country: addr.country || "",
        lat,
        lon,
      };
    }
  } catch {
    // fallback to coordinate label
  }

  return {
    id: `${lat.toFixed(3)},${lon.toFixed(3)}`,
    name: `Location (${lat.toFixed(2)}, ${lon.toFixed(2)})`,
    country: "",
    lat,
    lon,
  };
}

export const PRESET_SMOG_CITIES: CityResult[] = [
  { id: "delhi", name: "Delhi", admin1: "Delhi", country: "India", lat: 28.6139, lon: 77.209 },
  { id: "gurugram", name: "Gurugram", admin1: "Haryana", country: "India", lat: 28.4595, lon: 77.0266 },
  { id: "lahore", name: "Lahore", admin1: "Punjab", country: "Pakistan", lat: 31.5204, lon: 74.3587 },
  { id: "beijing", name: "Beijing", admin1: "Beijing", country: "China", lat: 39.9042, lon: 116.4074 },
  { id: "milan", name: "Milan", admin1: "Lombardy", country: "Italy", lat: 45.4642, lon: 9.19 },
  { id: "london", name: "London", admin1: "England", country: "United Kingdom", lat: 51.5074, lon: -0.1278 },
];
