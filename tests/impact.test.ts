import { describe, expect, it } from "vitest";
import { computeWindows } from "@/lib/aqi";
import {
  EMISSIONS_KG_CO2_PER_PKM,
  FUEL_COST_PER_KM_INR,
  INHALATION_RATE_M3_PER_MIN,
  calculateBatchErrandsImpact,
  calculateBoxFanHackImpact,
  calculateCommuteCo2Kg,
  calculateCommuteSwapImpact,
  calculateOnePotCookingImpact,
  calculateOutdoorPm25ExposureUg,
  calculateOutdoorWindowSwapImpact,
  computeSwapImpact,
  sumSelectedImpacts,
} from "@/lib/impact";
import type { AqiData, LifestyleProfile, SwapOption } from "@/lib/types";

const SAMPLE_PROFILE: LifestyleProfile = {
  city: "Delhi",
  lat: 28.6139,
  lon: 77.209,
  household: { adults: 2, kids: 1, kidAges: "6", elderly: false, respiratory: false },
  commute: { mode: "car", oneWayKm: 12 },
  home: { type: "apartment", windows: "drafty", purifier: false },
  budget: "medium",
};

const SAMPLE_AQI: AqiData = {
  city: "Delhi",
  lat: 28.6139,
  lon: 77.209,
  aqiUS: 310,
  pm25: 260,
  pm10: 290,
  no2: 120,
  category: { label: "Hazardous", severity: "hazardous", summary: "Severe smog" },
  timestamp: "2026-11-27T15:00:00.000Z",
  fetchedAt: "2026-11-27T15:05:00.000Z",
  timezone: "Asia/Kolkata",
  source: "open-meteo",
  sourceLabel: "Open-Meteo Air Quality API",
  isFallback: false,
  trend: "rising",
  bestWindow: { startLabel: "12:00", endLabel: "14:00", avgAqi: 195, avgPm25: 145 },
  peakWindow: { hourLabel: "21:00", aqi: 340, pm25: 290 },
  hourly: [],
};

describe("Deterministic Impact Engine (docs/06 constants)", () => {
  it("matches exact docs/06 emission, inhalation, and fuel constants", () => {
    expect(EMISSIONS_KG_CO2_PER_PKM.car).toBe(0.192);
    expect(EMISSIONS_KG_CO2_PER_PKM.bike).toBe(0.084);
    expect(EMISSIONS_KG_CO2_PER_PKM.bus).toBe(0.105);
    expect(EMISSIONS_KG_CO2_PER_PKM.metro).toBe(0.041);
    expect(EMISSIONS_KG_CO2_PER_PKM.walk).toBe(0);
    expect(EMISSIONS_KG_CO2_PER_PKM.cycle).toBe(0);
    expect(INHALATION_RATE_M3_PER_MIN).toBe(0.01);
    expect(FUEL_COST_PER_KM_INR.car).toBe(7.5);
    expect(FUEL_COST_PER_KM_INR.bike).toBe(2.5);
  });

  it("computes car 0.192 kg CO2/pkm * 12 km = 2.30 kg (docs/11 benchmark check)", () => {
    expect(calculateCommuteCo2Kg("car", 12)).toBe(2.3);
    expect(calculateCommuteCo2Kg("car", 24)).toBe(4.61);
    expect(calculateCommuteCo2Kg("metro", 24)).toBe(0.98);
    expect(calculateCommuteCo2Kg("walk", 20)).toBe(0);
  });

  it("computes outdoor PM2.5 exposure using pm25 * 0.010 * minutes", () => {
    expect(calculateOutdoorPm25ExposureUg(200, 30)).toBe(60);
    expect(calculateOutdoorPm25ExposureUg(260, 22)).toBe(57.2);
    expect(calculateOutdoorPm25ExposureUg(0, 60)).toBe(0);
  });

  it("calculates car -> metro 12 km one-way (24 km round trip) deterministically", () => {
    const impact = calculateCommuteSwapImpact({
      from: "car",
      to: "metro",
      oneWayKm: 12,
      pm25: 260,
      roundTrip: true,
    });
    // 24 km * (0.192 - 0.041) = 3.624 -> 3.62 kg CO2
    expect(impact.co2SavedKg).toBe(3.62);
    // Gross fuel: 24 * 7.5 = ₹180; est metro fare: 24 * 2.5 = ₹60; net = ₹120
    expect(impact.grossFuelSavedInr).toBe(180);
    expect(impact.moneySavedInr).toBe(120);
    // Exposure: round(24 * 0.9) = 22 min; 260 * 0.010 * 22 = 57.2 ug
    expect(impact.outdoorMinSaved).toBe(22);
    expect(impact.pm25AvoidedUg).toBe(57.2);
    expect(impact.source).toContain("DEFRA");
    expect(impact.sensitivityNote).toContain("±20–30%");
  });

  it("handles zero distance safely without NaN or negative values", () => {
    const impact = calculateCommuteSwapImpact({
      from: "car",
      to: "metro",
      oneWayKm: 0,
      pm25: 250,
    });
    expect(impact.co2SavedKg).toBe(0);
    expect(impact.moneySavedInr).toBe(0);
    expect(impact.pm25AvoidedUg).toBe(0);
    expect(impact.outdoorMinSaved).toBe(0);
  });

  it("computes outdoor window time-shift PM2.5 avoidance accurately", () => {
    const impact = calculateOutdoorWindowSwapImpact({
      peakPm25: 290,
      bestPm25: 145,
      durationMin: 45,
    });
    // (290 - 145) * 0.010 * 45 = 65.25 -> 65.3 ug
    expect(impact.pm25AvoidedUg).toBe(65.3);
    expect(impact.outdoorMinSaved).toBe(45);
    expect(impact.co2SavedKg).toBe(0);
  });

  it("computes DIY box-fan HEPA hack, one-pot cooking, and errand batching deterministically", () => {
    const fan = calculateBoxFanHackImpact(250);
    // 250 * 0.45 * 0.40 = 45 ug/m3 reduction * 0.010 * 240 min = 108.0 ug
    expect(fan.pm25AvoidedUg).toBe(108);

    const cook = calculateOnePotCookingImpact();
    // 1.2 kWh * 0.214 = 0.2568 -> 0.26 kg CO2
    expect(cook.co2SavedKg).toBe(0.26);
    expect(cook.moneySavedInr).toBe(15);

    const errand = calculateBatchErrandsImpact("car", 200);
    // 6 km * 0.192 = 1.15 kg CO2, 6 * 7.5 = ₹45
    expect(errand.co2SavedKg).toBe(1.15);
    expect(errand.moneySavedInr).toBe(45);
  });

  it("sums multiple active swaps cleanly without floating-point drift", () => {
    const s1: SwapOption = {
      id: "1",
      swapKind: "car_to_metro",
      label: "Car to Metro",
      from: "Car",
      to: "Metro",
      impact: computeSwapImpact("car_to_metro", SAMPLE_PROFILE, SAMPLE_AQI),
    };
    const s2: SwapOption = {
      id: "2",
      swapKind: "one_pot_cooking",
      label: "One-pot",
      from: "Frying",
      to: "One-pot",
      impact: computeSwapImpact("one_pot_cooking", SAMPLE_PROFILE, SAMPLE_AQI),
    };

    const total = sumSelectedImpacts([s1, s2]);
    expect(total.activeCount).toBe(2);
    expect(total.co2SavedKg).toBe(3.88);
    expect(total.moneySavedInr).toBe(135);
    expect(total.pm25AvoidedUg).toBe(77.2);
  });

  it("selects safest daytime outdoor window by instantaneous hourly PM2.5, not lagged 24h AQI", () => {
    const hourly = [
      { time: "2026-11-27T07:00", hourLabel: "07:00", aqiUS: 201, pm25: 224.0 },
      { time: "2026-11-27T08:00", hourLabel: "08:00", aqiUS: 204, pm25: 241.2 },
      { time: "2026-11-27T14:00", hourLabel: "14:00", aqiUS: 214, pm25: 65.7 },
      { time: "2026-11-27T15:00", hourLabel: "15:00", aqiUS: 215, pm25: 64.5 },
      { time: "2026-11-27T23:00", hourLabel: "23:00", aqiUS: 233, pm25: 261.7 },
    ];
    const { bestWindow, peakWindow } = computeWindows(hourly, 229, 254);
    expect(bestWindow.startLabel).toBe("14:00");
    expect(bestWindow.endLabel).toBe("16:00");
    expect(bestWindow.avgPm25).toBe(65.1);
    expect(peakWindow.hourLabel).toBe("23:00");
    expect(peakWindow.pm25).toBe(261.7);
  });
});
