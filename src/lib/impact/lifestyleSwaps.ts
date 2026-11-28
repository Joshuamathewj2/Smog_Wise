/**
 * Deterministic impact calculators for indoor air hacks, cooking, errands, and school carpools.
 */

import {
  BATCH_ERRANDS_EXPOSURE_MIN,
  BATCH_ERRANDS_KM_AVOIDED,
  BOX_FAN_EVENING_MINUTES,
  BOX_FAN_FILTRATION_EFFICIENCY,
  BOX_FAN_INDOOR_INFILTRATION,
  EMISSIONS_KG_CO2_PER_PKM,
  FUEL_COST_PER_KM_INR,
  IMPACT_SOURCES,
  INHALATION_RATE_M3_PER_MIN,
  LPG_KG_CO2_PER_KWH,
  ONE_POT_COOKING_DURATION_MIN,
  ONE_POT_COOKING_SPIKE_UGM3,
  ONE_POT_KWH_SAVED_PER_DAY,
  ONE_POT_MONEY_SAVED_INR,
  SENSITIVITY_NOTE,
} from "@/constants/impact";
import type { CommuteMode, ImpactMetrics } from "@/types";
import {
  calculateCommuteCo2Kg,
  calculateOutdoorPm25ExposureUg,
  roundMetric,
} from "./calculators";

/**
 * Computes indoor PM2.5 avoided by running a DIY box-fan + HEPA/MERV-13 filter over 4 evening hours.
 */
export function calculateBoxFanHackImpact(pm25: number): ImpactMetrics {
  const indoorReductionUgm3 = roundMetric(
    pm25 * BOX_FAN_INDOOR_INFILTRATION * BOX_FAN_FILTRATION_EFFICIENCY,
    1
  );
  const pm25AvoidedUg = calculateOutdoorPm25ExposureUg(
    indoorReductionUgm3,
    BOX_FAN_EVENING_MINUTES
  );

  return {
    pm25AvoidedUg,
    outdoorMinSaved: 0,
    co2SavedKg: 0,
    moneySavedInr: 0,
    method: `Assumes indoor baseline ≈ 45% of outdoor PM2.5 (${roundMetric(pm25 * BOX_FAN_INDOOR_INFILTRATION, 1)} µg/m³) and 40% reduction (${indoorReductionUgm3} µg/m³) over ${BOX_FAN_EVENING_MINUTES} evening min × 0.010 m³/min = ${pm25AvoidedUg} µg avoided.`,
    constantsUsed: [
      `OUTDOOR_PM25=${pm25} µg/m³`,
      `INDOOR_INFILTRATION_RATIO=${BOX_FAN_INDOOR_INFILTRATION}`,
      `DIY_FILTER_REDUCTION=${BOX_FAN_FILTRATION_EFFICIENCY}`,
      `INHALATION_RATE=${INHALATION_RATE_M3_PER_MIN} m³/min`,
    ],
    source: `${IMPACT_SOURCES.epa}; US EPA DIY Air Cleaner guidance (epa.gov/air-research/research-diy-air-cleaners-reduce-wildfire-smoke-indoors)`,
    sensitivityNote:
      "Actual indoor PM2.5 reduction depends strongly on room volume, window sealing, and filter seal integrity (MERV-13 / HEPA).",
  };
}

/**
 * Computes CO2, LPG spend, and indoor PM2.5 avoided by covered one-pot/electric cooking.
 */
export function calculateOnePotCookingImpact(): ImpactMetrics {
  const co2SavedKg = roundMetric(ONE_POT_KWH_SAVED_PER_DAY * LPG_KG_CO2_PER_KWH, 2);
  const pm25AvoidedUg = calculateOutdoorPm25ExposureUg(
    ONE_POT_COOKING_SPIKE_UGM3,
    ONE_POT_COOKING_DURATION_MIN
  );

  return {
    pm25AvoidedUg,
    outdoorMinSaved: 0,
    co2SavedKg,
    moneySavedInr: ONE_POT_MONEY_SAVED_INR,
    method:
      `CO₂: ${ONE_POT_KWH_SAVED_PER_DAY} kWh LPG saved × ${LPG_KG_CO2_PER_KWH} kg CO₂e/kWh = ${co2SavedKg} kg. ` +
      `Indoor PM2.5 spike avoided: ~${ONE_POT_COOKING_SPIKE_UGM3} µg/m³ × 0.010 m³/min × ${ONE_POT_COOKING_DURATION_MIN} min = ${pm25AvoidedUg} µg. Est. ₹${ONE_POT_MONEY_SAVED_INR}/day LPG saved.`,
    constantsUsed: [
      `LPG_FACTOR=${LPG_KG_CO2_PER_KWH} kg CO₂e/kWh`,
      `ENERGY_SAVED=${ONE_POT_KWH_SAVED_PER_DAY} kWh/day`,
      `INHALATION_RATE=${INHALATION_RATE_M3_PER_MIN} m³/min`,
    ],
    source: `${IMPACT_SOURCES.defra}; ${IMPACT_SOURCES.epa}`,
    sensitivityNote:
      "Cooking PM2.5 spikes vary widely by oil type, ventilation/chimney use, and stove fuel (gas vs induction).",
  };
}

/**
 * Computes deterministic savings from batching local errands into one trip (6 km avoided).
 */
export function calculateBatchErrandsImpact(mode: CommuteMode, pm25: number): ImpactMetrics {
  const effectiveMode: CommuteMode = mode === "bike" ? "bike" : "car";
  const co2SavedKg = calculateCommuteCo2Kg(effectiveMode, BATCH_ERRANDS_KM_AVOIDED);
  const moneySavedInr = roundMetric(
    FUEL_COST_PER_KM_INR[effectiveMode] * BATCH_ERRANDS_KM_AVOIDED,
    0
  );
  const pm25AvoidedUg = calculateOutdoorPm25ExposureUg(pm25, BATCH_ERRANDS_EXPOSURE_MIN);

  return {
    pm25AvoidedUg,
    outdoorMinSaved: BATCH_ERRANDS_EXPOSURE_MIN,
    co2SavedKg,
    moneySavedInr,
    method: `Combining local errands avoids ~${BATCH_ERRANDS_KM_AVOIDED} km ${effectiveMode} travel: ${BATCH_ERRANDS_KM_AVOIDED} km × ${EMISSIONS_KG_CO2_PER_PKM[effectiveMode]} kg/pkm = ${co2SavedKg} kg CO₂, ₹${moneySavedInr} fuel, and ${BATCH_ERRANDS_EXPOSURE_MIN} min traffic exposure (${pm25AvoidedUg} µg PM2.5).`,
    constantsUsed: [
      `EMISSIONS[${effectiveMode}]=${EMISSIONS_KG_CO2_PER_PKM[effectiveMode]} kg CO₂e/pkm`,
      `FUEL[${effectiveMode}]=₹${FUEL_COST_PER_KM_INR[effectiveMode]}/km`,
      `KM_AVOIDED=${BATCH_ERRANDS_KM_AVOIDED} km`,
    ],
    source: `${IMPACT_SOURCES.defra}; ${IMPACT_SOURCES.epa}; ${IMPACT_SOURCES.fuel}`,
    sensitivityNote: SENSITIVITY_NOTE,
  };
}

/**
 * Computes deterministic per-household savings from sharing a 2-family school carpool.
 */
export function calculateSchoolCarpoolImpact(oneWayKm: number, pm25: number): ImpactMetrics {
  const schoolRoundTripKm = Math.max(4, Math.min(16, roundMetric(oneWayKm * 0.8, 0) || 8));
  const kmSavedPerFamily = roundMetric(schoolRoundTripKm / 2, 1);
  const co2SavedKg = calculateCommuteCo2Kg("car", kmSavedPerFamily);
  const moneySavedInr = roundMetric(FUEL_COST_PER_KM_INR.car * kmSavedPerFamily, 0);
  const outdoorMinSaved = Math.round(kmSavedPerFamily * 2);
  const pm25AvoidedUg = calculateOutdoorPm25ExposureUg(pm25, outdoorMinSaved);

  return {
    pm25AvoidedUg,
    outdoorMinSaved,
    co2SavedKg,
    moneySavedInr,
    method: `2-family carpool halves a ${schoolRoundTripKm} km school run (${kmSavedPerFamily} km saved/household): ${kmSavedPerFamily} km × 0.192 kg/pkm = ${co2SavedKg} kg CO₂, ₹${moneySavedInr} fuel, and ${outdoorMinSaved} min roadside drop-off exposure (${pm25AvoidedUg} µg PM2.5).`,
    constantsUsed: [
      `EMISSIONS[car]=${EMISSIONS_KG_CO2_PER_PKM.car} kg CO₂e/pkm`,
      `FUEL[car]=₹${FUEL_COST_PER_KM_INR.car}/km`,
      `KM_SAVED=${kmSavedPerFamily} km`,
    ],
    source: `${IMPACT_SOURCES.defra}; ${IMPACT_SOURCES.epa}; ${IMPACT_SOURCES.fuel}`,
    sensitivityNote: SENSITIVITY_NOTE,
  };
}
