/**
 * City search bar with autocomplete dropdown, geolocation trigger, and quick-pick presets.
 */

"use client";

import React, { useEffect, useRef } from "react";
import { AlertTriangle, Loader2, MapPin, Navigation, Search, X } from "lucide-react";
import { PRESET_SMOG_CITIES } from "@/constants/aqi";
import { useCitySearch, useGeolocation } from "@/hooks";
import type { CityResult } from "@/types";
import { Button } from "./ui/Button";
import { Chip } from "./ui/Chip";
import { Input } from "./ui/Input";

export interface CitySearchProps {
  selectedCity: CityResult | null;
  onSelectCity: (city: CityResult) => void;
  loadingAqi: boolean;
}

/**
 * Allows searching any global city, detecting browser location, or picking a preset smog city.
 */
export const CitySearch = React.memo(function CitySearch({
  selectedCity,
  onSelectCity,
  loadingAqi,
}: CitySearchProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const {
    query,
    results,
    open,
    searching,
    searchError,
    setQuery,
    setOpen,
    clearSearch,
    submitManualSearch,
  } = useCitySearch(selectedCity?.name);
  const { geoLoading, geoError, clearGeoError, detectLocation } = useGeolocation();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [setOpen]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitManualSearch(onSelectCity);
  };

  const handleGeolocate = () => {
    detectLocation((place) => {
      onSelectCity(place);
      setQuery(place.name);
      setOpen(false);
    });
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
              clearGeoError();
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
                  onClick={clearSearch}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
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
                <li key={city.id} role="option" aria-selected={selectedCity?.id === city.id}>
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
                      <MapPin className="h-4 w-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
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
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Navigation className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>Use My Location</span>
          </Button>
        </div>
      </form>

      {(searchError || geoError) && (
        <div
          role="alert"
          aria-live="assertive"
          className="flex items-center gap-2 rounded-tile border border-border bg-warning-bg px-3.5 py-2.5 text-sm font-medium text-warning-text"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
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
              aria-pressed={active}
              onClick={() => {
                onSelectCity(city);
                setQuery(city.name);
                setOpen(false);
                clearGeoError();
              }}
            >
              {city.name}
            </Chip>
          );
        })}
      </div>
    </div>
  );
});
