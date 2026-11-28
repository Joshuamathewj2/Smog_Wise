/**
 * City forward geocoding (Open-Meteo) and reverse geocoding (OpenStreetMap Nominatim).
 */

import {
  GEOCODE_TIMEOUT_MS,
  NOMINATIM_REVERSE_ENDPOINT,
  NOMINATIM_TIMEOUT_MS,
  OPEN_METEO_GEOCODE_ENDPOINT,
} from "@/constants/aqi";
import type { CityGeocoder, CityResult } from "@/types";

interface OpenMeteoGeocodeItem {
  id?: number;
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

interface OpenMeteoGeocodeResponse {
  results?: OpenMeteoGeocodeItem[];
}

interface NominatimResponse {
  address?: {
    city?: string;
    town?: string;
    suburb?: string;
    state_district?: string;
    state?: string;
    country?: string;
  };
}

/**
 * Searches matching cities globally using the zero-key Open-Meteo Geocoding API.
 */
export async function searchCities(
  query: string,
  fetchFn: typeof fetch = fetch
): Promise<CityResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const params = new URLSearchParams({
    name: q,
    count: "6",
    language: "en",
    format: "json",
  });
  const url = `${OPEN_METEO_GEOCODE_ENDPOINT}?${params.toString()}`;

  const res = await fetchFn(url, {
    signal: AbortSignal.timeout(GEOCODE_TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Open-Meteo Geocoding HTTP ${res.status}`);
  }

  const data = (await res.json()) as OpenMeteoGeocodeResponse;
  const results = Array.isArray(data.results) ? data.results : [];

  return results.map((item) => ({
    id: String(item.id ?? `${item.latitude},${item.longitude}`),
    name: item.name,
    admin1: item.admin1,
    country: item.country || "",
    lat: Number(item.latitude),
    lon: Number(item.longitude),
  }));
}

/**
 * Resolves GPS coordinates to a human-readable city label via OpenStreetMap Nominatim.
 */
export async function reverseGeocode(
  lat: number,
  lon: number,
  fetchFn: typeof fetch = fetch
): Promise<CityResult> {
  try {
    const url = `${NOMINATIM_REVERSE_ENDPOINT}?format=json&lat=${lat}&lon=${lon}&zoom=10`;
    const res = await fetchFn(url, {
      headers: { "User-Agent": "SmogWise-Hackathon-App/1.0" },
      signal: AbortSignal.timeout(NOMINATIM_TIMEOUT_MS),
      cache: "no-store",
    });
    if (res.ok) {
      const json = (await res.json()) as NominatimResponse;
      const addr = json.address ?? {};
      const cityName =
        addr.city ||
        addr.town ||
        addr.suburb ||
        addr.state_district ||
        addr.state ||
        "Current Location";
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
    // Fall back to coordinate label when reverse geocoding is unavailable.
  }

  return {
    id: `${lat.toFixed(3)},${lon.toFixed(3)}`,
    name: `Location (${lat.toFixed(2)}, ${lon.toFixed(2)})`,
    country: "",
    lat,
    lon,
  };
}

/**
 * Liskov-substitutable CityGeocoder adapter backed by Open-Meteo + Nominatim.
 */
export const openMeteoCityGeocoder: CityGeocoder = {
  name: "open-meteo-nominatim",
  searchCities: (query) => searchCities(query),
  reverseGeocode: (lat, lon) => reverseGeocode(lat, lon),
};
