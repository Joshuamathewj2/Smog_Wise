/**
 * Hook for browser-local persistence of the family lifestyle profile, selected city, and colony tips.
 */

"use client";

import { useCallback, useEffect, useState } from "react";
import { DEFAULT_CITY } from "@/constants/aqi";
import {
  COMMUNITY_STORAGE_KEY,
  DEMO_FAMILY_PROFILE,
  MAX_COMMUNITY_TIPS,
  PROFILE_STORAGE_KEY,
  SEEDED_COMMUNITY_TIPS,
} from "@/constants/defaults";
import type { CityResult, CommunityTip, LifestyleProfile, NewCommunityTipInput } from "@/types";

export interface UseLocalPreferencesReturn {
  selectedCity: CityResult;
  profile: LifestyleProfile;
  communityTips: CommunityTip[];
  setProfile: React.Dispatch<React.SetStateAction<LifestyleProfile>>;
  selectCity: (city: CityResult) => void;
  loadDemoPreset: () => void;
  addCommunityTip: (tip: NewCommunityTipInput) => void;
  upvoteTip: (id: string) => void;
}

/**
 * Manages privacy-first localStorage state for the household profile and local colony board.
 */
export function useLocalPreferences(): UseLocalPreferencesReturn {
  const [selectedCity, setSelectedCity] = useState<CityResult>(DEFAULT_CITY);
  const [profile, setProfile] = useState<LifestyleProfile>(DEMO_FAMILY_PROFILE);
  const [communityTips, setCommunityTips] = useState<CommunityTip[]>(SEEDED_COMMUNITY_TIPS);

  useEffect(() => {
    try {
      const savedProfile = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (savedProfile) {
        const parsed = JSON.parse(savedProfile) as Partial<LifestyleProfile>;
        if (parsed?.city && typeof parsed.lat === "number" && typeof parsed.lon === "number") {
          setProfile(parsed as LifestyleProfile);
          setSelectedCity({
            id: `${parsed.lat},${parsed.lon}`,
            name: parsed.city,
            country: parsed.country || "",
            lat: parsed.lat,
            lon: parsed.lon,
          });
        }
      }
      const savedTips = localStorage.getItem(COMMUNITY_STORAGE_KEY);
      if (savedTips) {
        const parsedTips = JSON.parse(savedTips) as CommunityTip[];
        if (Array.isArray(parsedTips) && parsedTips.length > 0) {
          setCommunityTips(parsedTips);
        }
      }
    } catch {
      // Ignore corrupted localStorage values cleanly.
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore browser storage quota errors.
    }
  }, [profile]);

  const selectCity = useCallback((city: CityResult) => {
    setSelectedCity(city);
    setProfile((prev) => ({
      ...prev,
      city: city.name,
      country: city.country,
      lat: city.lat,
      lon: city.lon,
    }));
  }, []);

  const loadDemoPreset = useCallback(() => {
    setSelectedCity(DEFAULT_CITY);
    setProfile(DEMO_FAMILY_PROFILE);
  }, []);

  const addCommunityTip = useCallback((tip: NewCommunityTipInput) => {
    const newPost: CommunityTip = {
      ...tip,
      id: `user-${Date.now()}`,
      createdAt: new Date().toISOString(),
      isExample: false,
      upvotes: 1,
    };
    setCommunityTips((prev) => {
      const updated = [newPost, ...prev].slice(0, MAX_COMMUNITY_TIPS);
      try {
        localStorage.setItem(COMMUNITY_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage write failures.
      }
      return updated;
    });
  }, []);

  const upvoteTip = useCallback((id: string) => {
    setCommunityTips((prev) => {
      const updated = prev.map((t) => (t.id === id ? { ...t, upvotes: t.upvotes + 1 } : t));
      try {
        localStorage.setItem(COMMUNITY_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage write failures.
      }
      return updated;
    });
  }, []);

  return {
    selectedCity,
    profile,
    communityTips,
    setProfile,
    selectCity,
    loadDemoPreset,
    addCommunityTip,
    upvoteTip,
  };
}
