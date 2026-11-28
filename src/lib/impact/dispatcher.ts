/**
 * Swap dispatcher, default display metadata, and ledger aggregation for the Impact Engine.
 */

import type {
  AqiData,
  ImpactMetrics,
  ImpactTotals,
  LifestyleProfile,
  SwapKind,
  SwapMetadata,
  SwapOption,
} from "@/types";
import {
  calculateCommuteSwapImpact,
  calculateOutdoorWindowSwapImpact,
  roundMetric,
} from "./calculators";
import {
  calculateBatchErrandsImpact,
  calculateBoxFanHackImpact,
  calculateOnePotCookingImpact,
  calculateSchoolCarpoolImpact,
} from "./lifestyleSwaps";

/**
 * Hydrates deterministic impact metrics for any supported swap kind.
 */
export function computeSwapImpact(
  swapKind: SwapKind,
  profile: LifestyleProfile,
  aqi: AqiData
): ImpactMetrics {
  const effectiveKm = Math.max(2, profile.commute.oneWayKm || 10);

  switch (swapKind) {
    case "car_to_metro":
      return calculateCommuteSwapImpact({ from: "car", to: "metro", oneWayKm: effectiveKm, pm25: aqi.pm25 });
    case "car_to_bus":
      return calculateCommuteSwapImpact({ from: "car", to: "bus", oneWayKm: effectiveKm, pm25: aqi.pm25 });
    case "car_to_wfh":
      return calculateCommuteSwapImpact({ from: "car", to: "wfh", oneWayKm: effectiveKm, pm25: aqi.pm25 });
    case "bike_to_metro":
      return calculateCommuteSwapImpact({ from: "bike", to: "metro", oneWayKm: effectiveKm, pm25: aqi.pm25 });
    case "bike_to_bus":
      return calculateCommuteSwapImpact({ from: "bike", to: "bus", oneWayKm: effectiveKm, pm25: aqi.pm25 });
    case "bike_to_wfh":
      return calculateCommuteSwapImpact({ from: "bike", to: "wfh", oneWayKm: effectiveKm, pm25: aqi.pm25 });
    case "shift_outdoor_window":
      return calculateOutdoorWindowSwapImpact({
        peakPm25: Math.max(aqi.peakWindow.pm25, aqi.pm25),
        bestPm25: Math.min(aqi.bestWindow.avgPm25, aqi.pm25),
        durationMin: 45,
      });
    case "box_fan_hepa_hack":
      return calculateBoxFanHackImpact(aqi.pm25);
    case "one_pot_cooking":
      return calculateOnePotCookingImpact();
    case "batch_errands":
      return calculateBatchErrandsImpact(profile.commute.mode, aqi.pm25);
    case "carpool_school_run":
      return calculateSchoolCarpoolImpact(effectiveKm, aqi.pm25);
  }
}

/**
 * Returns default human-readable labels ("from" -> "to") for a given swap kind.
 */
export function getDefaultSwapMetadata(
  swapKind: SwapKind,
  profile: LifestyleProfile,
  aqi: AqiData
): SwapMetadata {
  const km = Math.max(2, profile.commute.oneWayKm || 10);
  switch (swapKind) {
    case "car_to_metro":
      return { label: `Swap ${km} km car commute → Metro`, from: "Car", to: "Metro" };
    case "car_to_bus":
      return { label: `Swap ${km} km car commute → Public Bus`, from: "Car", to: "Bus" };
    case "car_to_wfh":
      return { label: "Work from home on peak smog day", from: `${km} km Car`, to: "WFH" };
    case "bike_to_metro":
      return { label: `Swap ${km} km two-wheeler → Metro`, from: "Motorbike", to: "Metro" };
    case "bike_to_bus":
      return { label: `Swap ${km} km two-wheeler → Bus`, from: "Motorbike", to: "Bus" };
    case "bike_to_wfh":
      return { label: "Work from home instead of riding", from: `${km} km Bike`, to: "WFH" };
    case "shift_outdoor_window":
      return {
        label: `Shift outdoor play to ${aqi.bestWindow.startLabel}–${aqi.bestWindow.endLabel}`,
        from: `Peak (${aqi.peakWindow.hourLabel})`,
        to: `Best (${aqi.bestWindow.startLabel})`,
      };
    case "box_fan_hepa_hack":
      return {
        label: "Run DIY box-fan + HEPA/MERV-13 filter tonight",
        from: "Unfiltered room",
        to: "DIY HEPA room",
      };
    case "one_pot_cooking":
      return {
        label: "Switch to covered one-pot / induction meals",
        from: "Open frying",
        to: "One-pot covered",
      };
    case "batch_errands":
      return {
        label: "Batch errands & deliveries into one weekly trip",
        from: "Separate trips",
        to: "Batched trip",
      };
    case "carpool_school_run":
      return {
        label: "Share school run with 1 neighbor family",
        from: "Solo car run",
        to: "2-family carpool",
      };
  }
}

/**
 * Aggregates CO2, PM2.5 exposure, peak minutes, and INR savings across active swaps.
 */
export function sumSelectedImpacts(swaps: SwapOption[]): ImpactTotals {
  return swaps.reduce<ImpactTotals>(
    (acc, swap) => ({
      pm25AvoidedUg: roundMetric(acc.pm25AvoidedUg + swap.impact.pm25AvoidedUg, 1),
      outdoorMinSaved: acc.outdoorMinSaved + swap.impact.outdoorMinSaved,
      co2SavedKg: roundMetric(acc.co2SavedKg + swap.impact.co2SavedKg, 2),
      moneySavedInr: Math.round(acc.moneySavedInr + swap.impact.moneySavedInr),
      activeCount: acc.activeCount + 1,
    }),
    {
      pm25AvoidedUg: 0,
      outdoorMinSaved: 0,
      co2SavedKg: 0,
      moneySavedInr: 0,
      activeCount: 0,
    }
  );
}
