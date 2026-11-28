/**
 * Hook for debounced city geocoding search and dropdown state management.
 */

"use client";

import { useCallback, useEffect, useState } from "react";
import type { CityResult } from "@/types";

export interface UseCitySearchReturn {
  query: string;
  results: CityResult[];
  open: boolean;
  searching: boolean;
  searchError: string | null;
  setQuery: (next: string) => void;
  setOpen: (next: boolean) => void;
  clearSearch: () => void;
  submitManualSearch: (onSelect: (city: CityResult) => void) => Promise<void>;
}

/**
 * Handles debounced `/api/geocode?q=` autocomplete lookups and explicit form submission.
 */
export function useCitySearch(selectedCityName?: string): UseCitySearchReturn {
  const [query, setQueryState] = useState(selectedCityName ?? "");
  const [results, setResults] = useState<CityResult[]>([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedCityName) {
      setQueryState(selectedCityName);
    }
  }, [selectedCityName]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2 || trimmed.toLowerCase() === selectedCityName?.toLowerCase()) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(trimmed)}`);
        const data = (await res.json()) as { results?: CityResult[]; error?: string };
        if (!res.ok) {
          setSearchError(data.error || "Could not search cities");
          setResults([]);
        } else {
          setResults(data.results || []);
          setOpen(true);
        }
      } catch {
        setSearchError("Network error while searching cities. Try a quick-pick city below.");
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, selectedCityName]);

  const setQuery = useCallback((next: string) => {
    setQueryState(next);
    setSearchError(null);
  }, []);

  const clearSearch = useCallback(() => {
    setQueryState("");
    setResults([]);
    setOpen(false);
    setSearchError(null);
  }, []);

  const submitManualSearch = useCallback(
    async (onSelect: (city: CityResult) => void) => {
      const trimmed = query.trim();
      if (trimmed.length < 2) {
        setSearchError("Enter at least 2 letters of a city name (e.g., Delhi).");
        return;
      }
      if (results.length > 0) {
        onSelect(results[0]);
        setOpen(false);
        return;
      }
      setSearching(true);
      setSearchError(null);
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(trimmed)}`);
        const data = (await res.json()) as { results?: CityResult[] };
        if (data.results && data.results.length > 0) {
          onSelect(data.results[0]);
          setOpen(false);
        } else {
          setSearchError(`No city found for "${trimmed}". Try a nearby major city.`);
        }
      } catch {
        setSearchError("City search unavailable right now. Choose a quick-pick city below.");
      } finally {
        setSearching(false);
      }
    },
    [query, results]
  );

  return {
    query,
    results,
    open,
    searching,
    searchError,
    setQuery,
    setOpen,
    clearSearch,
    submitManualSearch,
  };
}
