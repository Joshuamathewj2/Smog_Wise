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
  calculateSchoolCarpoolImpact,
  computeSwapImpact,
  getDefaultSwapMetadata,
  sumSelectedImpacts,
} from "@/lib/impact";
import type { SwapKind, SwapOption } from "@/types";
import { TEST_AQI_SEVERE, TEST_PROFILE } from "./fixtures";

describe("Deterministic Impact Engine (100% branch & formula coverage)", () => {
  it("matches exact DEFRA/EPA emission, inhalation, and fuel constants", () => {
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

  it("computes car, metro, and walk CO2 deterministically", () => {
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

  it("calculates car -> metro, bus, wfh and bike -> metro, wfh deterministically", () => {
    const carMetro = calculateCommuteSwapImpact({
      from: "car",
      to: "metro",
      oneWayKm: 12,
      pm25: 260,
      roundTrip: true,
    });
    expect(carMetro.co2SavedKg).toBe(3.62);
    expect(carMetro.grossFuelSavedInr).toBe(180);
    expect(carMetro.moneySavedInr).toBe(120);
    expect(carMetro.outdoorMinSaved).toBe(22);
    expect(carMetro.pm25AvoidedUg).toBe(57.2);
    expect(carMetro.source).toContain("DEFRA");
    expect(carMetro.sensitivityNote).toContain("±20–30%");

    const carWfhOneWay = calculateCommuteSwapImpact({
      from: "car",
      to: "wfh",
      oneWayKm: 10,
      pm25: 200,
      roundTrip: false,
    });
    expect(carWfhOneWay.moneySavedInr).toBe(75);
    expect(carWfhOneWay.method).toContain("one-way");

    const bikeWfh = calculateCommuteSwapImpact({
      from: "bike",
      to: "wfh",
      oneWayKm: 10,
      pm25: 200,
    });
    expect(bikeWfh.outdoorMinSaved).toBeGreaterThan(20);

    const bikeBus = calculateCommuteSwapImpact({
      from: "bike",
      to: "bus",
      oneWayKm: 10,
      pm25: 200,
    });
    expect(bikeBus.outdoorMinSaved).toBeGreaterThan(0);

    const carBus = calculateCommuteSwapImpact({
      from: "car",
      to: "bus",
      oneWayKm: 10,
      pm25: 200,
    });
    expect(carBus.co2SavedKg).toBeGreaterThan(0);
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

  it("computes outdoor shift, DIY box fan, one-pot cooking, errands, and school carpool", () => {
    const shift = calculateOutdoorWindowSwapImpact({ peakPm25: 290, bestPm25: 145 });
    expect(shift.pm25AvoidedUg).toBe(65.3);
    expect(shift.outdoorMinSaved).toBe(45);

    expect(calculateBoxFanHackImpact(250).pm25AvoidedUg).toBe(108);

    const cook = calculateOnePotCookingImpact();
    expect(cook.co2SavedKg).toBe(0.26);
    expect(cook.moneySavedInr).toBe(15);

    const errandCar = calculateBatchErrandsImpact("car", 200);
    expect(errandCar.co2SavedKg).toBe(1.15);
    expect(errandCar.moneySavedInr).toBe(45);

    const errandBike = calculateBatchErrandsImpact("bike", 200);
    expect(errandBike.moneySavedInr).toBe(15);

    const carpool = calculateSchoolCarpoolImpact(12, 200);
    expect(carpool.co2SavedKg).toBeGreaterThan(0);
    expect(calculateSchoolCarpoolImpact(0, 200).co2SavedKg).toBeGreaterThan(0);
  });

  it("dispatches all 11 SwapKind variants and metadata cleanly", () => {
    const allKinds: SwapKind[] = [
      "car_to_metro",
      "car_to_bus",
      "car_to_wfh",
      "bike_to_metro",
      "bike_to_bus",
      "bike_to_wfh",
      "shift_outdoor_window",
      "box_fan_hepa_hack",
      "one_pot_cooking",
      "batch_errands",
      "carpool_school_run",
    ];
    for (const kind of allKinds) {
      const impact = computeSwapImpact(kind, TEST_PROFILE, TEST_AQI_SEVERE);
      const meta = getDefaultSwapMetadata(kind, TEST_PROFILE, TEST_AQI_SEVERE);
      expect(impact.method.length).toBeGreaterThan(10);
      expect(meta.label.length).toBeGreaterThan(3);
      expect(meta.from.length).toBeGreaterThan(1);
      expect(meta.to.length).toBeGreaterThan(1);
    }
  });

  it("sums multiple active swaps cleanly without floating-point drift", () => {
    const s1: SwapOption = {
      id: "1",
      swapKind: "car_to_metro",
      label: "Car to Metro",
      from: "Car",
      to: "Metro",
      impact: computeSwapImpact("car_to_metro", TEST_PROFILE, TEST_AQI_SEVERE),
    };
    const s2: SwapOption = {
      id: "2",
      swapKind: "one_pot_cooking",
      label: "One-pot",
      from: "Frying",
      to: "One-pot",
      impact: computeSwapImpact("one_pot_cooking", TEST_PROFILE, TEST_AQI_SEVERE),
    };

    const total = sumSelectedImpacts([s1, s2]);
    expect(total.activeCount).toBe(2);
    expect(total.co2SavedKg).toBe(3.88);
    expect(total.moneySavedInr).toBe(135);
    expect(total.pm25AvoidedUg).toBe(77.2);
  });

  it("selects safest daytime outdoor window by instantaneous hourly PM2.5", () => {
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
