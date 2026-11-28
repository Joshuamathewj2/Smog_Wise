/**
 * Open/Closed Strategy Registry and ledger aggregation for the Deterministic Impact Engine.
 * New swaps can be registered via `createSwapStrategyRegistry` without modifying dispatcher code.
 */

import type {
  AqiData,
  ImpactMetrics,
  ImpactTotals,
  LifestyleProfile,
  SwapKind,
  SwapMetadata,
  SwapOption,
  SwapStrategy,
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

const effectiveCommuteKm = (profile: LifestyleProfile): number =>
  Math.max(2, profile.commute.oneWayKm || 10);

const makeCommuteStrategy = (
  kind: SwapKind,
  from: "car" | "bike",
  to: "metro" | "bus" | "wfh",
  metaFn: (km: number) => SwapMetadata
): SwapStrategy => ({
  kind,
  computeImpact: (profile, aqi) =>
    calculateCommuteSwapImpact({
      from,
      to,
      oneWayKm: effectiveCommuteKm(profile),
      pm25: aqi.pm25,
    }),
  getMetadata: (profile) => metaFn(effectiveCommuteKm(profile)),
});

/**
 * Built-in strategy registry mapping each SwapKind to its deterministic calculator and metadata.
 */
export const DEFAULT_SWAP_STRATEGIES: Readonly<Record<SwapKind, SwapStrategy>> = {
  car_to_metro: makeCommuteStrategy("car_to_metro", "car", "metro", (km) => ({
    label: `Swap ${km} km car commute → Metro`,
    from: "Car",
    to: "Metro",
  })),
  car_to_bus: makeCommuteStrategy("car_to_bus", "car", "bus", (km) => ({
    label: `Swap ${km} km car commute → Public Bus`,
    from: "Car",
    to: "Bus",
  })),
  car_to_wfh: makeCommuteStrategy("car_to_wfh", "car", "wfh", (km) => ({
    label: "Work from home on peak smog day",
    from: `${km} km Car`,
    to: "WFH",
  })),
  bike_to_metro: makeCommuteStrategy("bike_to_metro", "bike", "metro", (km) => ({
    label: `Swap ${km} km two-wheeler → Metro`,
    from: "Motorbike",
    to: "Metro",
  })),
  bike_to_bus: makeCommuteStrategy("bike_to_bus", "bike", "bus", (km) => ({
    label: `Swap ${km} km two-wheeler → Bus`,
    from: "Motorbike",
    to: "Bus",
  })),
  bike_to_wfh: makeCommuteStrategy("bike_to_wfh", "bike", "wfh", (km) => ({
    label: "Work from home instead of riding",
    from: `${km} km Bike`,
    to: "WFH",
  })),
  shift_outdoor_window: {
    kind: "shift_outdoor_window",
    computeImpact: (_profile, aqi) =>
      calculateOutdoorWindowSwapImpact({
        peakPm25: Math.max(aqi.peakWindow.pm25, aqi.pm25),
        bestPm25: Math.min(aqi.bestWindow.avgPm25, aqi.pm25),
        durationMin: 45,
      }),
    getMetadata: (_profile, aqi) => ({
      label: `Shift outdoor play to ${aqi.bestWindow.startLabel}–${aqi.bestWindow.endLabel}`,
      from: `Peak (${aqi.peakWindow.hourLabel})`,
      to: `Best (${aqi.bestWindow.startLabel})`,
    }),
  },
  box_fan_hepa_hack: {
    kind: "box_fan_hepa_hack",
    computeImpact: (_profile, aqi) => calculateBoxFanHackImpact(aqi.pm25),
    getMetadata: () => ({
      label: "Run DIY box-fan + HEPA/MERV-13 filter tonight",
      from: "Unfiltered room",
      to: "DIY HEPA room",
    }),
  },
  one_pot_cooking: {
    kind: "one_pot_cooking",
    computeImpact: () => calculateOnePotCookingImpact(),
    getMetadata: () => ({
      label: "Switch to covered one-pot / induction meals",
      from: "Open frying",
      to: "One-pot covered",
    }),
  },
  batch_errands: {
    kind: "batch_errands",
    computeImpact: (profile, aqi) => calculateBatchErrandsImpact(profile.commute.mode, aqi.pm25),
    getMetadata: () => ({
      label: "Batch errands & deliveries into one weekly trip",
      from: "Separate trips",
      to: "Batched trip",
    }),
  },
  carpool_school_run: {
    kind: "carpool_school_run",
    computeImpact: (profile, aqi) =>
      calculateSchoolCarpoolImpact(effectiveCommuteKm(profile), aqi.pm25),
    getMetadata: () => ({
      label: "Share school run with 1 neighbor family",
      from: "Solo car run",
      to: "2-family carpool",
    }),
  },
};

/**
 * Creates an extensible strategy registry (Open/Closed Principle) merging built-in and custom strategies.
 */
export function createSwapStrategyRegistry(
  extensions: readonly SwapStrategy[] = []
): ReadonlyMap<string, SwapStrategy> {
  const map = new Map<string, SwapStrategy>(Object.entries(DEFAULT_SWAP_STRATEGIES));
  for (const strategy of extensions) {
    map.set(strategy.kind, strategy);
  }
  return map;
}

/**
 * Hydrates deterministic impact metrics for any registered swap strategy.
 */
export function computeSwapImpact(
  swapKind: string,
  profile: LifestyleProfile,
  aqi: AqiData,
  registry: ReadonlyMap<string, SwapStrategy> = createSwapStrategyRegistry()
): ImpactMetrics {
  const strategy = registry.get(swapKind) ?? DEFAULT_SWAP_STRATEGIES.batch_errands;
  return strategy.computeImpact(profile, aqi);
}

/**
 * Returns default human-readable labels ("from" -> "to") for a registered swap strategy.
 */
export function getDefaultSwapMetadata(
  swapKind: string,
  profile: LifestyleProfile,
  aqi: AqiData,
  registry: ReadonlyMap<string, SwapStrategy> = createSwapStrategyRegistry()
): SwapMetadata {
  const strategy = registry.get(swapKind) ?? DEFAULT_SWAP_STRATEGIES.batch_errands;
  return strategy.getMetadata(profile, aqi);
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
    { pm25AvoidedUg: 0, outdoorMinSaved: 0, co2SavedKg: 0, moneySavedInr: 0, activeCount: 0 }
  );
}
