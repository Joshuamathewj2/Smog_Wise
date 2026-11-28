/**
 * Hook for fetching live hyperlocal AQI telemetry for the selected city.
 */

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { AqiData, CityResult } from "@/types";

export interface UseAqiDataReturn {
  aqi: AqiData | null;
  loadingAqi: boolean;
  aqiError: string | null;
  lastUpdatedLabel: string;
  setAqi: React.Dispatch<React.SetStateAction<AqiData | null>>;
  refreshAqi: () => Promise<void>;
}

/**
 * Fetches and caches live AQI readings from `/api/aqi` whenever `selectedCity` changes.
 */
export function useAqiData(selectedCity: CityResult): UseAqiDataReturn {
  const [aqi, setAqi] = useState<AqiData | null>(null);
  const [loadingAqi, setLoadingAqi] = useState<boolean>(true);
  const [aqiError, setAqiError] = useState<string | null>(null);

  const loadAqiForCity = useCallback(async (city: CityResult) => {
    setLoadingAqi(true);
    setAqiError(null);
    try {
      const params = new URLSearchParams({
        lat: String(city.lat),
        lon: String(city.lon),
        city: city.name,
      });
      const res = await fetch(`/api/aqi?${params.toString()}`);
      const data = (await res.json()) as AqiData & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to fetch air quality");
      }
      setAqi(data);
    } catch (err) {
      setAqiError(err instanceof Error ? err.message : "Could not load live AQI");
    } finally {
      setLoadingAqi(false);
    }
  }, []);

  useEffect(() => {
    void loadAqiForCity({
      id: selectedCity.id,
      name: selectedCity.name,
      admin1: selectedCity.admin1,
      country: selectedCity.country,
      lat: selectedCity.lat,
      lon: selectedCity.lon,
    });
  }, [
    selectedCity.id,
    selectedCity.name,
    selectedCity.admin1,
    selectedCity.country,
    selectedCity.lat,
    selectedCity.lon,
    loadAqiForCity,
  ]);

  const refreshAqi = useCallback(async () => {
    await loadAqiForCity(selectedCity);
  }, [loadAqiForCity, selectedCity]);

  const lastUpdatedLabel = useMemo(() => {
    if (!aqi?.fetchedAt) return loadingAqi ? "Updating…" : "—";
    const parsed = new Date(aqi.fetchedAt);
    if (Number.isNaN(parsed.getTime())) return aqi.timestamp;
    return parsed.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }, [aqi?.fetchedAt, aqi?.timestamp, loadingAqi]);

  return {
    aqi,
    loadingAqi,
    aqiError,
    lastUpdatedLabel,
    setAqi,
    refreshAqi,
  };
}
