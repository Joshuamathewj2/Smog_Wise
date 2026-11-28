/**
 * Hook for resolving browser GPS geolocation into a CityResult via `/api/geocode`.
 */

"use client";

import { useCallback, useState } from "react";
import type { CityResult } from "@/types";

export interface UseGeolocationReturn {
  geoLoading: boolean;
  geoError: string | null;
  clearGeoError: () => void;
  detectLocation: (onResolved: (city: CityResult) => void) => void;
}

/**
 * Requests user geolocation permission and reverse-geocodes coordinates safely.
 */
export function useGeolocation(): UseGeolocationReturn {
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const clearGeoError = useCallback(() => setGeoError(null), []);

  const detectLocation = useCallback((onResolved: (city: CityResult) => void) => {
    setGeoError(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoError("Browser location is unavailable. Please search for your city above.");
      return;
    }

    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(`/api/geocode?lat=${latitude}&lon=${longitude}`);
          const data = (await res.json()) as { results?: CityResult[] };
          const place: CityResult = data.results?.[0] ?? {
            id: `${latitude},${longitude}`,
            name: "Current Location",
            country: "",
            lat: latitude,
            lon: longitude,
          };
          onResolved(place);
        } catch {
          setGeoError("Could not resolve coordinates. Try typing your city name.");
        } finally {
          setGeoLoading(false);
        }
      },
      (err) => {
        setGeoLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError(
            "Location permission denied — no problem, type any city or tap a quick pick."
          );
        } else {
          setGeoError("Could not detect location. Type your city name instead.");
        }
      },
      { timeout: 8000 }
    );
  }, []);

  return {
    geoLoading,
    geoError,
    clearGeoError,
    detectLocation,
  };
}
