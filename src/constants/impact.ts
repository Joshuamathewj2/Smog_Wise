/**
 * Deterministic Impact Engine conversion constants, citations, and swap identifiers.
 */

import type { CommuteMode, SwapKind } from "@/types";

/**
 * UK DEFRA / DESNZ greenhouse gas conversion factors (kg CO2e per passenger-km).
 * Regional sensitivity: Indian petrol/diesel fleet & grid mix may differ by ±20–30%.
 */
export const EMISSIONS_KG_CO2_PER_PKM: Record<CommuteMode, number> = {
  car: 0.192,
  bike: 0.084,
  bus: 0.105,
  metro: 0.041,
  walk: 0,
  cycle: 0,
  wfh: 0,
};

/**
 * Adult light-activity / daily-average inhalation rate (m^3 per minute).
 * Aligns with US EPA Exposure Factors Handbook Ch. 6 (0.010 m^3/min = 14.4 m^3/day).
 */
export const INHALATION_RATE_M3_PER_MIN = 0.01;

/**
 * Estimated direct fuel cost per km in INR.
 */
export const FUEL_COST_PER_KM_INR: Record<CommuteMode, number> = {
  car: 7.5,
  bike: 2.5,
  bus: 0,
  metro: 0,
  walk: 0,
  cycle: 0,
  wfh: 0,
};

/**
 * Transparent estimated public-transit fare per km in INR so net savings account for ticket cost.
 */
export const EST_TRANSIT_FARE_PER_KM_INR: Record<CommuteMode, number> = {
  car: 0,
  bike: 0,
  bus: 1.5,
  metro: 2.5,
  walk: 0,
  cycle: 0,
  wfh: 0,
};

/**
 * UK DEFRA LPG combustion factor (~0.214 kg CO2e/kWh); ~1.2 kWh saved/day via covered cooking.
 */
export const LPG_KG_CO2_PER_KWH = 0.214;
export const ONE_POT_KWH_SAVED_PER_DAY = 1.2;
export const ONE_POT_MONEY_SAVED_INR = 15;
export const ONE_POT_COOKING_SPIKE_UGM3 = 80;
export const ONE_POT_COOKING_DURATION_MIN = 25;

export const BOX_FAN_INDOOR_INFILTRATION = 0.45;
export const BOX_FAN_FILTRATION_EFFICIENCY = 0.4;
export const BOX_FAN_EVENING_MINUTES = 240;

export const BATCH_ERRANDS_KM_AVOIDED = 6;
export const BATCH_ERRANDS_EXPOSURE_MIN = 15;
export const DEFAULT_OUTDOOR_SHIFT_MIN = 45;
export const MONTHLY_SMOG_WEEKDAYS = 22;

export const VALID_SWAP_KINDS: ReadonlySet<SwapKind> = new Set<SwapKind>([
  "car_to_metro",
  "car_to_bus",
  "car_to_wfh",
  "bike_to_metro",
  "bike_to_bus",
  "bike_to_wfh",
  "shift_outdoor_window",
  "one_pot_cooking",
  "batch_errands",
  "box_fan_hepa_hack",
  "carpool_school_run",
]);

export const IMPACT_SOURCES = {
  defra:
    "UK Gov (DEFRA/DESNZ) GHG Conversion Factors (gov.uk/government/collections/government-conversion-factors-for-company-reporting)",
  epa: "US EPA Exposure Factors Handbook Ch. 6 — Inhalation Rates (epa.gov/expobox/exposure-factors-handbook-chapter-6)",
  fuel: "Indian urban petrol/diesel fuel baseline (₹7.5/km car, ₹2.5/km two-wheeler) minus est. transit fare",
} as const;

export const SENSITIVITY_NOTE =
  "Approximation: UK DEFRA transport factors and average urban fares vary ±20–30% by vehicle age, occupancy, fuel type, and local grid mix. Exposure uses 0.010 m³/min average adult inhalation (children and active play differ).";
