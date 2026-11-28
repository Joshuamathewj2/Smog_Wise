/**
 * Core deterministic CO2, PM2.5 inhalation, commute swap, and outdoor window calculators.
 */

import {
  DEFAULT_OUTDOOR_SHIFT_MIN,
  EMISSIONS_KG_CO2_PER_PKM,
  EST_TRANSIT_FARE_PER_KM_INR,
  FUEL_COST_PER_KM_INR,
  IMPACT_SOURCES,
  INHALATION_RATE_M3_PER_MIN,
  SENSITIVITY_NOTE,
} from "@/constants/impact";
import type { CommuteMode, ImpactMetrics } from "@/types";

/**
 * Rounds a floating-point number cleanly to the requested decimal places.
 */
export function roundMetric(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Computes kg CO2e emitted for a given commute mode and total distance in km.
 */
export function calculateCommuteCo2Kg(mode: CommuteMode, totalDistanceKm: number): number {
  const safeKm = Math.max(0, totalDistanceKm);
  return roundMetric(EMISSIONS_KG_CO2_PER_PKM[mode] * safeKm, 2);
}

/**
 * Computes inhaled PM2.5 mass (µg) over a duration (minutes) at light adult activity.
 */
export function calculateOutdoorPm25ExposureUg(pm25Ugm3: number, minutes: number): number {
  const safePm25 = Math.max(0, pm25Ugm3);
  const safeMin = Math.max(0, minutes);
  return roundMetric(safePm25 * INHALATION_RATE_M3_PER_MIN * safeMin, 1);
}

/**
 * Computes deterministic CO2, PM2.5 exposure, and net INR savings for a commute mode swap.
 */
export function calculateCommuteSwapImpact(params: {
  from: CommuteMode;
  to: CommuteMode;
  oneWayKm: number;
  pm25: number;
  roundTrip?: boolean;
}): ImpactMetrics {
  const { from, to, oneWayKm, pm25, roundTrip = true } = params;
  const totalKm = Math.max(0, oneWayKm) * (roundTrip ? 2 : 1);

  const fromFactor = EMISSIONS_KG_CO2_PER_PKM[from];
  const toFactor = EMISSIONS_KG_CO2_PER_PKM[to];
  const co2SavedKg = roundMetric(Math.max(0, (fromFactor - toFactor) * totalKm), 2);

  const grossFuelSavedInr = roundMetric(
    Math.max(0, (FUEL_COST_PER_KM_INR[from] - FUEL_COST_PER_KM_INR[to]) * totalKm),
    0
  );
  const transitCostInr = roundMetric(EST_TRANSIT_FARE_PER_KM_INR[to] * totalKm, 0);
  const moneySavedInr = roundMetric(Math.max(0, grossFuelSavedInr - transitCostInr), 0);

  let exposureFactorMinPerKm = 0.9;
  if (from === "bike") {
    exposureFactorMinPerKm = to === "wfh" ? 1.8 : 1.4;
  } else if (to === "wfh") {
    exposureFactorMinPerKm = 1.25;
  } else if (to === "bus") {
    exposureFactorMinPerKm = 0.55;
  }

  const outdoorMinSaved =
    totalKm === 0 ? 0 : Math.min(60, Math.max(8, Math.round(totalKm * exposureFactorMinPerKm)));
  const pm25AvoidedUg = calculateOutdoorPm25ExposureUg(pm25, outdoorMinSaved);

  const method =
    `CO₂: ${totalKm} km ${roundTrip ? "round-trip" : "one-way"} × (${fromFactor} − ${toFactor} kg/pkm) = ${co2SavedKg} kg. ` +
    `PM2.5 avoided: ${pm25} µg/m³ × 0.010 m³/min × ${outdoorMinSaved} min traffic-corridor exposure = ${pm25AvoidedUg} µg. ` +
    `Money: ₹${grossFuelSavedInr} fuel saved` +
    (transitCostInr > 0
      ? ` − ₹${transitCostInr} est. ${to} fare = ₹${moneySavedInr} net/day.`
      : ` = ₹${moneySavedInr}/day.`);

  return {
    pm25AvoidedUg,
    outdoorMinSaved,
    co2SavedKg,
    moneySavedInr,
    grossFuelSavedInr,
    method,
    constantsUsed: [
      `EMISSIONS[${from}]=${fromFactor} kg CO₂e/pkm`,
      `EMISSIONS[${to}]=${toFactor} kg CO₂e/pkm`,
      `INHALATION_RATE=${INHALATION_RATE_M3_PER_MIN} m³/min`,
      `FUEL[${from}]=₹${FUEL_COST_PER_KM_INR[from]}/km`,
      ...(transitCostInr > 0 ? [`EST_FARE[${to}]=₹${EST_TRANSIT_FARE_PER_KM_INR[to]}/km`] : []),
    ],
    source: `${IMPACT_SOURCES.defra}; ${IMPACT_SOURCES.epa}; ${IMPACT_SOURCES.fuel}`,
    sensitivityNote: SENSITIVITY_NOTE,
  };
}

/**
 * Computes deterministic PM2.5 exposure avoided by shifting outdoor time from peak to best window.
 */
export function calculateOutdoorWindowSwapImpact(params: {
  peakPm25: number;
  bestPm25: number;
  durationMin?: number;
}): ImpactMetrics {
  const durationMin = params.durationMin ?? DEFAULT_OUTDOOR_SHIFT_MIN;
  const deltaPm25 = Math.max(0, roundMetric(params.peakPm25 - params.bestPm25, 1));
  const pm25AvoidedUg = calculateOutdoorPm25ExposureUg(deltaPm25, durationMin);

  return {
    pm25AvoidedUg,
    outdoorMinSaved: durationMin,
    co2SavedKg: 0,
    moneySavedInr: 0,
    method: `PM2.5 avoided: (${params.peakPm25} − ${params.bestPm25} µg/m³) × 0.010 m³/min × ${durationMin} min = ${pm25AvoidedUg} µg inhaled PM2.5 avoided by time-shifting outdoor activity.`,
    constantsUsed: [
      `PEAK_PM25=${params.peakPm25} µg/m³`,
      `BEST_WINDOW_PM25=${params.bestPm25} µg/m³`,
      `INHALATION_RATE=${INHALATION_RATE_M3_PER_MIN} m³/min`,
      `DURATION=${durationMin} min`,
    ],
    source: `${IMPACT_SOURCES.epa}; Live hourly PM2.5 forecast from Open-Meteo Air Quality API`,
    sensitivityNote:
      "Hourly PM2.5 values are model forecasts; active children breathe faster than 0.010 m³/min, so actual exposure avoided during active play can be higher.",
  };
}
