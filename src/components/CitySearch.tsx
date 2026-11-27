"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, MapPin, Navigation, Search, X } from "lucide-react";
import { PRESET_SMOG_CITIES } from "@/lib/aqi";
import type { CityResult } from "@/lib/types";

interface CitySearchProps {
  selectedCity: CityResult | null;
  onSelectCity: (city: CityResult) => void;
  loadingAqi: boolean;
}

export function CitySearch({ selectedCity, onSelectCity, loadingAqi }: CitySearchProps) {
  const [query, setQuery] = useState(selectedCity?.name ?? "");
  const [results, setResults] = useState<CityResult[]>([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selectedCity?.name) {
      setQuery(selectedCity.name);
    }
  }, [selectedCity?.name]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2 || trimmed.toLowerCase() === selectedCity?.name.toLowerCase()) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(trimmed)}`);
        const data = await res.json();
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
  }, [query, selectedCity?.name]);

  const handleGeolocate = () => {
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
          const data = await res.json();
          const place: CityResult = data.results?.[0] ?? {
            id: `${latitude},${longitude}`,
            name: `Current Location`,
            country: "",
            lat: latitude,
            lon: longitude,
          };
          onSelectCity(place);
          setQuery(place.name);
          setOpen(false);
        } catch {
          setGeoError("Could not resolve coordinates. Try typing your city name.");
        } finally {
          setGeoLoading(false);
        }
      },
      (err) => {
        setGeoLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError("Location permission denied — no problem, type any city or tap a quick pick.");
        } else {
          setGeoError("Could not detect location. Type your city name instead.");
        }
      },
      { timeout: 8000 }
    );
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSearchError("Enter at least 2 letters of a city name (e.g., Delhi).");
      return;
    }
    if (results.length > 0) {
      onSelectCity(results[0]);
      setOpen(false);
      return;
    }
    setSearching(true);
    setSearchError(null);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (data.results?.length > 0) {
        onSelectCity(data.results[0]);
        setOpen(false);
      } else {
        setSearchError(`No city found for "${trimmed}". Try a nearby major city.`);
      }
    } catch {
      setSearchError("City search unavailable right now. Choose a quick-pick city below.");
    } finally {
      setSearching(false);
    }
  };

  return (
    <div ref={containerRef} className="space-y-3">
      <form onSubmit={handleManualSubmit} className="flex flex-col gap-2.5 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor="city-search-input" className="sr-only">
            Search your city
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          />
          <input
            id="city-search-input"
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchError(null);
            }}
            onFocus={() => {
              if (results.length > 0) setOpen(true);
            }}
            placeholder="Where does your family live? (e.g., Delhi, Lahore, Beijing, Milan)"
            autoComplete="off"
            className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-10 text-base text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear city search"
              onClick={() => {
                setQuery("");
                setResults([]);
                setOpen(false);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          )}

          {open && results.length > 0 && (
            <ul
              role="listbox"
              aria-label="Matching cities"
              className="absolute z-30 mt-1.5 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
            >
              {results.map((city) => (
                <li key={city.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCity(city);
                      setQuery(city.name);
                      setOpen(false);
                    }}
                    className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm hover:bg-emerald-50"
                  >
                    <span className="flex items-center gap-2 font-medium text-slate-900">
                      <MapPin className="h-4 w-4 text-emerald-700" />
                      {city.name}
                      {city.admin1 ? `, ${city.admin1}` : ""}
                    </span>
                    <span className="text-xs text-slate-500">{city.country}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={searching || loadingAqi}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-900 disabled:opacity-60"
          >
            {searching || loadingAqi ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            Check AQI
          </button>

          <button
            type="button"
            onClick={handleGeolocate}
            disabled={geoLoading || loadingAqi}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-700 shadow-sm transition hover:border-emerald-700 hover:text-emerald-800 disabled:opacity-60"
          >
            {geoLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Navigation className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">Use my location</span>
            <span className="sm:hidden">Locate</span>
          </button>
        </div>
      </form>

      {(searchError || geoError) && (
        <p role="alert" className="text-sm font-medium text-amber-800">
          {searchError || geoError}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-medium text-slate-600">Quick-pick cities:</span>
        {PRESET_SMOG_CITIES.map((city) => {
          const active = selectedCity?.name.toLowerCase() === city.name.toLowerCase();
          return (
            <button
              key={city.id}
              type="button"
              onClick={() => {
                onSelectCity(city);
                setQuery(city.name);
                setOpen(false);
                setSearchError(null);
              }}
              className={`rounded-full px-3 py-1 font-medium transition ${
                active
                  ? "bg-emerald-800 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-emerald-600 hover:text-emerald-900"
              }`}
            >
              {city.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
