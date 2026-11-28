/**
 * Barrel export for the Deterministic Impact Engine constants, calculators, and ledger helpers.
 */

export {
  EMISSIONS_KG_CO2_PER_PKM,
  EST_TRANSIT_FARE_PER_KM_INR,
  FUEL_COST_PER_KM_INR,
  IMPACT_SOURCES as SOURCES,
  INHALATION_RATE_M3_PER_MIN,
  LPG_KG_CO2_PER_KWH,
  ONE_POT_KWH_SAVED_PER_DAY,
  SENSITIVITY_NOTE,
} from "@/constants/impact";
export {
  calculateCommuteCo2Kg,
  calculateCommuteSwapImpact,
  calculateOutdoorPm25ExposureUg,
  calculateOutdoorWindowSwapImpact,
  roundMetric,
} from "./calculators";
export {
  DEFAULT_SWAP_STRATEGIES,
  computeSwapImpact,
  createSwapStrategyRegistry,
  getDefaultSwapMetadata,
  sumSelectedImpacts,
} from "./dispatcher";
export {
  calculateBatchErrandsImpact,
  calculateBoxFanHackImpact,
  calculateOnePotCookingImpact,
  calculateSchoolCarpoolImpact,
} from "./lifestyleSwaps";
