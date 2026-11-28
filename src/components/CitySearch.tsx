"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2, MapPin, Navigation, Search, X } from "lucide-react";
import { PRESET_SMOG_CITIES } from "@/lib/aqi";
import type { CityResult } from "@/lib/types";
import { Button } from "./ui/Button";
import { Chip } from "./ui/Chip";
import { Input } from "./ui/Input";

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
    <div ref={containerRef} className="space-y-4">
      <form onSubmit={handleManualSubmit} className="flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <Input
            id="city-search-input"
            label="Search your city"
            hideLabel
            inputSize="lg"
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchError(null);
            }}
            onFocus={() => {
              if (results.length > 0) setOpen(true);
            }}
            placeholder="Search any city worldwide (e.g., Delhi, Lahore, Beijing, Milan)"
            autoComplete="off"
            leftIcon={<Search className="h-5 w-5" strokeWidth={1.75} />}
            rightSlot={
              query ? (
                <button
                  type="button"
                  aria-label="Clear city search"
                  onClick={() => {
                    setQuery("");
                    setResults([]);
                    setOpen(false);
                  }}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              ) : undefined
            }
          />

          {open && results.length > 0 && (
            <ul
              role="listbox"
              aria-label="Matching cities"
              className="absolute z-30 mt-2 w-full divide-y divide-border overflow-hidden rounded-tile border border-border bg-surface shadow-card"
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
                    className="flex h-12 w-full items-center justify-between px-4 text-left text-sm transition-colors hover:bg-surface-hover"
                  >
                    <span className="flex items-center gap-2.5 font-medium text-ink">
                      <MapPin className="h-4 w-4 text-primary" strokeWidth={1.75} />
                      <span>
                        {city.name}
                        {city.admin1 ? `, ${city.admin1}` : ""}
                      </span>
                    </span>
                    <span className="text-xs text-ink-secondary">{city.country}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            type="submit"
            variant="primary"
            size="xl"
            disabled={searching || loadingAqi}
            className="w-full sm:w-auto"
          >
            {searching || loadingAqi ? "Checking…" : "Check AQI"}
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="xl"
            onClick={handleGeolocate}
            disabled={geoLoading || loadingAqi}
            className="w-full sm:w-auto"
          >
            {geoLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
            ) : (
              <Navigation className="h-4 w-4" strokeWidth={1.75} />
            )}
            <span>Use My Location</span>
          </Button>
        </div>
      </form>

      {(searchError || geoError) && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-tile border border-border bg-warning-bg px-3.5 py-2.5 text-sm font-medium text-warning-text"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>{searchError || geoError}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-[13px] font-medium text-ink-secondary">Quick pick:</span>
        {PRESET_SMOG_CITIES.map((city) => {
          const active = selectedCity?.name.toLowerCase() === city.name.toLowerCase();
          return (
            <Chip
              key={city.id}
              selected={active}
              onClick={() => {
                onSelectCity(city);
                setQuery(city.name);
                setOpen(false);
                setSearchError(null);
              }}
            >
              {city.name}
            </Chip>
          );
        })}
      </div>
    </div>
  );
}
