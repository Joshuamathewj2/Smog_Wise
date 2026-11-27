import type { AqiData, CommuteMode, ImpactMetrics, LifestyleProfile, SwapKind, SwapOption } from "./types";

/**
 * Deterministic Impact Engine (docs/06_architecture.md)
 *
 * Principle: "The LLM proposes; the deterministic engine computes."
 * The LLM NEVER calculates or invents impact figures. Every number shown on an
 * Impact Card is computed here from documented, unit-tested constants.
 */

/**
 * UK DEFRA / DESNZ greenhouse gas conversion factors (kg CO2e per passenger-km).
 * Preserves exact constants documented in docs/06_architecture.md.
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
 * Aligns with docs/06_architecture.md (0.010 m^3/min = 14.4 m^3/day) and falls
 * within the US EPA Exposure Factors Handbook daily adult range (~15–16 m^3/day;
 * resting ~0.005 m^3/min, active outdoor exertion higher).
 */
export const INHALATION_RATE_M3_PER_MIN = 0.01;

/**
 * Estimated direct fuel cost per km in INR (docs/06_architecture.md).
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
 * Transparent estimated public-transit fare per km in INR so net savings never
 * ignore ticket cost (e.g., Delhi Metro average ~₹2.5/km, city bus ~₹1.5/km).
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
 * UK DEFRA LPG combustion factor (~0.214 kg CO2e/kWh); ~1.2 kWh saved/day via
 * covered one-pot/pressure cooking vs multi-burner frying.
 */
export const LPG_KG_CO2_PER_KWH = 0.214;
export const ONE_POT_KWH_SAVED_PER_DAY = 1.2;

export const SOURCES = {
  defra:
    "UK Gov (DEFRA/DESNZ) GHG Conversion Factors (gov.uk/government/collections/government-conversion-factors-for-company-reporting)",
  epa:
    "US EPA Exposure Factors Handbook Ch. 6 — Inhalation Rates (epa.gov/expobox/exposure-factors-handbook-chapter-6)",
  fuel:
    "Indian urban petrol/diesel fuel baseline (₹7.5/km car, ₹2.5/km two-wheeler) minus est. transit fare",
} as const;

export const SENSITIVITY_NOTE =
  "Approximation: UK DEFRA transport factors and average urban fares vary ±20–30% by vehicle age, occupancy, fuel type, and local grid mix. Exposure uses 0.010 m³/min average adult inhalation (children and active play differ).";

function round(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Core unit-tested helper: kg CO2e emitted for a given mode and total distance (km).
 * Example: calculateCommuteCo2Kg("car", 12) === 2.30
 */
export function calculateCommuteCo2Kg(mode: CommuteMode, totalDistanceKm: number): number {
  const safeKm = Math.max(0, totalDistanceKm);
  return round(EMISSIONS_KG_CO2_PER_PKM[mode] * safeKm, 2);
}

/**
 * Core unit-tested helper: outdoor PM2.5 mass inhaled (µg) over a given duration (minutes).
 * Formula (docs/06): pm25_ugm3 * 0.010 * minutes
 */
export function calculateOutdoorPm25ExposureUg(pm25Ugm3: number, minutes: number): number {
  const safePm25 = Math.max(0, pm25Ugm3);
  const safeMin = Math.max(0, minutes);
  return round(safePm25 * INHALATION_RATE_M3_PER_MIN * safeMin, 1);
}

/**
 * Computes deterministic impact of swapping commute mode `from` -> `to`.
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
  const co2SavedKg = round(Math.max(0, (fromFactor - toFactor) * totalKm), 2);

  const grossFuelSavedInr = round(Math.max(0, (FUEL_COST_PER_KM_INR[from] - FUEL_COST_PER_KM_INR[to]) * totalKm), 0);
  const transitCostInr = round(EST_TRANSIT_FARE_PER_KM_INR[to] * totalKm, 0);
  const moneySavedInr = round(Math.max(0, grossFuelSavedInr - transitCostInr), 0);

  // Estimate high-exposure road-corridor minutes avoided by switching to filtered metro / WFH / bus
  let exposureFactorMinPerKm = 0.9; // car in congested corridor -> metro/WFH (~22 min for 24 km)
  if (from === "bike") {
    exposureFactorMinPerKm = to === "wfh" ? 1.8 : 1.4; // open-air two-wheeler has much higher exposure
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
    (transitCostInr > 0 ? ` − ₹${transitCostInr} est. ${to} fare = ₹${moneySavedInr} net/day.` : ` = ₹${moneySavedInr}/day.`);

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
    source: `${SOURCES.defra}; ${SOURCES.epa}; ${SOURCES.fuel}`,
    sensitivityNote: SENSITIVITY_NOTE,
  };
}

/**
 * Computes deterministic impact of shifting a 45-minute outdoor walk/play session
 * from peak smog hours to today's cleanest daytime window.
 */
export function calculateOutdoorWindowSwapImpact(params: {
  peakPm25: number;
  bestPm25: number;
  durationMin?: number;
}): ImpactMetrics {
  const durationMin = params.durationMin ?? 45;
  const deltaPm25 = Math.max(0, round(params.peakPm25 - params.bestPm25, 1));
  const pm25AvoidedUg = calculateOutdoorPm25ExposureUg(deltaPm25, durationMin);

  return {
    pm25AvoidedUg,
    outdoorMinSaved: durationMin,
    co2SavedKg: 0,
    moneySavedInr: 0,
    method:
      `PM2.5 avoided: (${params.peakPm25} − ${params.bestPm25} µg/m³) × 0.010 m³/min × ${durationMin} min = ${pm25AvoidedUg} µg inhaled PM2.5 avoided by time-shifting outdoor activity.`,
    constantsUsed: [
      `PEAK_PM25=${params.peakPm25} µg/m³`,
      `BEST_WINDOW_PM25=${params.bestPm25} µg/m³`,
      `INHALATION_RATE=${INHALATION_RATE_M3_PER_MIN} m³/min`,
      `DURATION=${durationMin} min`,
    ],
    source: `${SOURCES.epa}; Live hourly PM2.5 forecast from Open-Meteo Air Quality API`,
    sensitivityNote:
      "Hourly PM2.5 values are model forecasts; active children breathe faster than 0.010 m³/min, so actual exposure avoided during active play can be higher.",
  };
}

/**
 * Computes deterministic impact of a DIY box-fan + HEPA/MERV-13 filter running
 * 4 evening hours (240 min) in a room without an existing air purifier.
 */
export function calculateBoxFanHackImpact(pm25: number): ImpactMetrics {
  const indoorInfiltration = 0.45;
  const filtrationEfficiency = 0.4;
  const eveningMinutes = 240;
  const indoorReductionUgm3 = round(pm25 * indoorInfiltration * filtrationEfficiency, 1);
  const pm25AvoidedUg = calculateOutdoorPm25ExposureUg(indoorReductionUgm3, eveningMinutes);

  return {
    pm25AvoidedUg,
    outdoorMinSaved: 0,
    co2SavedKg: 0,
    moneySavedInr: 0,
    method:
      `Assumes indoor baseline ≈ 45% of outdoor PM2.5 (${round(pm25 * indoorInfiltration, 1)} µg/m³) and 40% reduction (${indoorReductionUgm3} µg/m³) over ${eveningMinutes} evening min × 0.010 m³/min = ${pm25AvoidedUg} µg avoided.`,
    constantsUsed: [
      `OUTDOOR_PM25=${pm25} µg/m³`,
      `INDOOR_INFILTRATION_RATIO=${indoorInfiltration}`,
      `DIY_FILTER_REDUCTION=${filtrationEfficiency}`,
      `INHALATION_RATE=${INHALATION_RATE_M3_PER_MIN} m³/min`,
    ],
    source: `${SOURCES.epa}; US EPA DIY Air Cleaner guidance (epa.gov/air-research/research-diy-air-cleaners-reduce-wildfire-smoke-indoors)`,
    sensitivityNote:
      "Actual indoor PM2.5 reduction depends strongly on room volume, window sealing, and filter seal integrity (MERV-13 / HEPA).",
  };
}

/**
 * Computes deterministic impact of covered one-pot/electric cooking vs multi-burner frying
 * (reduces both indoor cooking PM2.5 spike and daily LPG consumption).
 */
export function calculateOnePotCookingImpact(): ImpactMetrics {
  const co2SavedKg = round(ONE_POT_KWH_SAVED_PER_DAY * LPG_KG_CO2_PER_KWH, 2);
  const moneySavedInr = 15; // ~0.10 kg LPG saved at subsidized/non-subsidized domestic cylinder rates
  const cookingSpikeUgm3 = 80; // conservative indoor PM2.5 spike avoided during 25 min high-heat frying
  const cookingMin = 25;
  const pm25AvoidedUg = calculateOutdoorPm25ExposureUg(cookingSpikeUgm3, cookingMin);

  return {
    pm25AvoidedUg,
    outdoorMinSaved: 0,
    co2SavedKg,
    moneySavedInr,
    method:
      `CO₂: ${ONE_POT_KWH_SAVED_PER_DAY} kWh LPG saved × ${LPG_KG_CO2_PER_KWH} kg CO₂e/kWh = ${co2SavedKg} kg. ` +
      `Indoor PM2.5 spike avoided: ~${cookingSpikeUgm3} µg/m³ × 0.010 m³/min × ${cookingMin} min = ${pm25AvoidedUg} µg. Est. ₹${moneySavedInr}/day LPG saved.`,
    constantsUsed: [
      `LPG_FACTOR=${LPG_KG_CO2_PER_KWH} kg CO₂e/kWh`,
      `ENERGY_SAVED=${ONE_POT_KWH_SAVED_PER_DAY} kWh/day`,
      `INHALATION_RATE=${INHALATION_RATE_M3_PER_MIN} m³/min`,
    ],
    source: `${SOURCES.defra}; ${SOURCES.epa}`,
    sensitivityNote:
      "Cooking PM2.5 spikes vary widely by oil type, ventilation/chimney use, and stove fuel (gas vs induction).",
  };
}

/**
 * Computes deterministic impact of batching errands/deliveries (avoiding 6 km local car/bike trip).
 */
export function calculateBatchErrandsImpact(mode: CommuteMode, pm25: number): ImpactMetrics {
  const effectiveMode: CommuteMode = mode === "bike" ? "bike" : "car";
  const kmAvoided = 6;
  const co2SavedKg = calculateCommuteCo2Kg(effectiveMode, kmAvoided);
  const moneySavedInr = round(FUEL_COST_PER_KM_INR[effectiveMode] * kmAvoided, 0);
  const outdoorMinSaved = 15;
  const pm25AvoidedUg = calculateOutdoorPm25ExposureUg(pm25, outdoorMinSaved);

  return {
    pm25AvoidedUg,
    outdoorMinSaved,
    co2SavedKg,
    moneySavedInr,
    method:
      `Combining local errands avoids ~${kmAvoided} km ${effectiveMode} travel: ${kmAvoided} km × ${EMISSIONS_KG_CO2_PER_PKM[effectiveMode]} kg/pkm = ${co2SavedKg} kg CO₂, ₹${moneySavedInr} fuel, and ${outdoorMinSaved} min traffic exposure (${pm25AvoidedUg} µg PM2.5).`,
    constantsUsed: [
      `EMISSIONS[${effectiveMode}]=${EMISSIONS_KG_CO2_PER_PKM[effectiveMode]} kg CO₂e/pkm`,
      `FUEL[${effectiveMode}]=₹${FUEL_COST_PER_KM_INR[effectiveMode]}/km`,
      `KM_AVOIDED=${kmAvoided} km`,
    ],
    source: `${SOURCES.defra}; ${SOURCES.epa}; ${SOURCES.fuel}`,
    sensitivityNote: SENSITIVITY_NOTE,
  };
}

/**
 * Computes deterministic impact of a 2-family school-run carpool (halves vehicle km per household).
 */
export function calculateSchoolCarpoolImpact(oneWayKm: number, pm25: number): ImpactMetrics {
  const schoolRoundTripKm = Math.max(4, Math.min(16, round(oneWayKm * 0.8, 0) || 8));
  const kmSavedPerFamily = round(schoolRoundTripKm / 2, 1);
  const co2SavedKg = calculateCommuteCo2Kg("car", kmSavedPerFamily);
  const moneySavedInr = round(FUEL_COST_PER_KM_INR.car * kmSavedPerFamily, 0);
  const outdoorMinSaved = Math.round(kmSavedPerFamily * 2);
  const pm25AvoidedUg = calculateOutdoorPm25ExposureUg(pm25, outdoorMinSaved);

  return {
    pm25AvoidedUg,
    outdoorMinSaved,
    co2SavedKg,
    moneySavedInr,
    method:
      `2-family carpool halves a ${schoolRoundTripKm} km school run (${kmSavedPerFamily} km saved/household): ${kmSavedPerFamily} km × 0.192 kg/pkm = ${co2SavedKg} kg CO₂, ₹${moneySavedInr} fuel, and ${outdoorMinSaved} min roadside drop-off exposure (${pm25AvoidedUg} µg PM2.5).`,
    constantsUsed: [
      `EMISSIONS[car]=${EMISSIONS_KG_CO2_PER_PKM.car} kg CO₂e/pkm`,
      `FUEL[car]=₹${FUEL_COST_PER_KM_INR.car}/km`,
      `KM_SAVED=${kmSavedPerFamily} km`,
    ],
    source: `${SOURCES.defra}; ${SOURCES.epa}; ${SOURCES.fuel}`,
    sensitivityNote: SENSITIVITY_NOTE,
  };
}

/**
 * Master dispatcher used server-side to hydrate EVERY swap option deterministically.
 */
export function computeSwapImpact(
  swapKind: SwapKind,
  profile: LifestyleProfile,
  aqi: AqiData
): ImpactMetrics {
  const effectiveKm = Math.max(2, profile.commute.oneWayKm || 10);

  switch (swapKind) {
    case "car_to_metro":
      return calculateCommuteSwapImpact({
        from: "car",
        to: "metro",
        oneWayKm: effectiveKm,
        pm25: aqi.pm25,
      });
    case "car_to_bus":
      return calculateCommuteSwapImpact({
        from: "car",
        to: "bus",
        oneWayKm: effectiveKm,
        pm25: aqi.pm25,
      });
    case "car_to_wfh":
      return calculateCommuteSwapImpact({
        from: "car",
        to: "wfh",
        oneWayKm: effectiveKm,
        pm25: aqi.pm25,
      });
    case "bike_to_metro":
      return calculateCommuteSwapImpact({
        from: "bike",
        to: "metro",
        oneWayKm: effectiveKm,
        pm25: aqi.pm25,
      });
    case "bike_to_bus":
      return calculateCommuteSwapImpact({
        from: "bike",
        to: "bus",
        oneWayKm: effectiveKm,
        pm25: aqi.pm25,
      });
    case "bike_to_wfh":
      return calculateCommuteSwapImpact({
        from: "bike",
        to: "wfh",
        oneWayKm: effectiveKm,
        pm25: aqi.pm25,
      });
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

export function getDefaultSwapMetadata(
  swapKind: SwapKind,
  profile: LifestyleProfile,
  aqi: AqiData
): { label: string; from: string; to: string } {
  const km = Math.max(2, profile.commute.oneWayKm || 10);
  switch (swapKind) {
    case "car_to_metro":
      return { label: `Swap ${km} km car commute → Metro`, from: "Car", to: "Metro" };
    case "car_to_bus":
      return { label: `Swap ${km} km car commute → Public Bus`, from: "Car", to: "Bus" };
    case "car_to_wfh":
      return { label: `Work from home on peak smog day`, from: `${km} km Car`, to: "WFH" };
    case "bike_to_metro":
      return { label: `Swap ${km} km two-wheeler → Metro`, from: "Motorbike", to: "Metro" };
    case "bike_to_bus":
      return { label: `Swap ${km} km two-wheeler → Bus`, from: "Motorbike", to: "Bus" };
    case "bike_to_wfh":
      return { label: `Work from home instead of riding`, from: `${km} km Bike`, to: "WFH" };
    case "shift_outdoor_window":
      return {
        label: `Shift outdoor play to ${aqi.bestWindow.startLabel}–${aqi.bestWindow.endLabel}`,
        from: `Peak (${aqi.peakWindow.hourLabel})`,
        to: `Best (${aqi.bestWindow.startLabel})`,
      };
    case "box_fan_hepa_hack":
      return { label: "Run DIY box-fan + HEPA/MERV-13 filter tonight", from: "Unfiltered room", to: "DIY HEPA room" };
    case "one_pot_cooking":
      return { label: "Switch to covered one-pot / induction meals", from: "Open frying", to: "One-pot covered" };
    case "batch_errands":
      return { label: "Batch errands & deliveries into one weekly trip", from: "Separate trips", to: "Batched trip" };
    case "carpool_school_run":
      return { label: "Share school run with 1 neighbor family", from: "Solo car run", to: "2-family carpool" };
  }
}

export function sumSelectedImpacts(swaps: SwapOption[]): {
  pm25AvoidedUg: number;
  outdoorMinSaved: number;
  co2SavedKg: number;
  moneySavedInr: number;
  activeCount: number;
} {
  return swaps.reduce(
    (acc, swap) => ({
      pm25AvoidedUg: round(acc.pm25AvoidedUg + swap.impact.pm25AvoidedUg, 1),
      outdoorMinSaved: acc.outdoorMinSaved + swap.impact.outdoorMinSaved,
      co2SavedKg: round(acc.co2SavedKg + swap.impact.co2SavedKg, 2),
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
