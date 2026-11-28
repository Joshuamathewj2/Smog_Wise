import { describe, expect, it } from "vitest";
import {
  API_MAX_BODY_BYTES,
  API_RATE_LIMITS,
  BUDGET_OPTIONS,
  COMMUTE_OPTIONS,
  COMMUNITY_CATEGORY_LABELS,
  DEFAULT_CITY,
  DEMO_FAMILY_PROFILE,
  EMISSIONS_KG_CO2_PER_PKM,
  HAZARDOUS_AQI_CATEGORY,
  HOME_TYPES,
  MEDICAL_DISCLAIMER,
  PM25_SEVERITY_THRESHOLDS,
  PRESET_SMOG_CITIES,
  REFERENCE_LINKS,
  SEEDED_COMMUNITY_TIPS,
  US_AQI_CATEGORIES,
  VALID_SWAP_KINDS,
  WINDOW_SEALS,
} from "@/constants";

describe("Constants & Domain Tables Shape", () => {
  it("defines strictly ascending US AQI and PM2.5 breakpoint thresholds", () => {
    for (let i = 1; i < US_AQI_CATEGORIES.length; i++) {
      expect(US_AQI_CATEGORIES[i].maxUsAqi).toBeGreaterThan(US_AQI_CATEGORIES[i - 1].maxUsAqi);
    }
    for (let i = 1; i < PM25_SEVERITY_THRESHOLDS.length; i++) {
      expect(PM25_SEVERITY_THRESHOLDS[i].maxPm25).toBeGreaterThan(
        PM25_SEVERITY_THRESHOLDS[i - 1].maxPm25
      );
    }
    expect(HAZARDOUS_AQI_CATEGORY.severity).toBe("hazardous");
  });

  it("includes valid coordinates on all preset cities and demo profile", () => {
    expect(PRESET_SMOG_CITIES.length).toBeGreaterThanOrEqual(5);
    expect(DEFAULT_CITY).toEqual(PRESET_SMOG_CITIES[0]);
    for (const city of PRESET_SMOG_CITIES) {
      expect(city.lat).toBeGreaterThanOrEqual(-90);
      expect(city.lat).toBeLessThanOrEqual(90);
      expect(city.lon).toBeGreaterThanOrEqual(-180);
      expect(city.lon).toBeLessThanOrEqual(180);
    }
    expect(DEMO_FAMILY_PROFILE.household.adults).toBeGreaterThanOrEqual(1);
    expect(SEEDED_COMMUNITY_TIPS.every((t) => t.isExample)).toBe(true);
  });

  it("exposes UI options, security limits, impact factors, and medical disclaimer", () => {
    expect(COMMUTE_OPTIONS).toHaveLength(7);
    expect(BUDGET_OPTIONS).toHaveLength(3);
    expect(HOME_TYPES).toEqual(["apartment", "house"]);
    expect(WINDOW_SEALS).toEqual(["sealed", "drafty"]);
    expect(Object.keys(COMMUNITY_CATEGORY_LABELS)).toHaveLength(4);
    expect(REFERENCE_LINKS.every((l) => l.href.startsWith("https://"))).toBe(true);
    expect(VALID_SWAP_KINDS.size).toBe(11);
    expect(EMISSIONS_KG_CO2_PER_PKM.car).toBeGreaterThan(EMISSIONS_KG_CO2_PER_PKM.metro);
    expect(API_MAX_BODY_BYTES).toBe(16 * 1024);
    expect(Object.keys(API_RATE_LIMITS)).toEqual(["aqi", "geocode", "plan", "chat", "health"]);
    expect(MEDICAL_DISCLAIMER.toLowerCase()).toContain("not medical advice");
  });
});
