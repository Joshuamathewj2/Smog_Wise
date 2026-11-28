/**
 * Barrel export for air quality classification, fetching, and geocoding modules.
 */

export { PRESET_SMOG_CITIES } from "@/constants/aqi";
export { classifyUsAqi, computeTrend, computeWindows, extractHourLabel, extractHourNumber } from "./classify";
export { reverseGeocode, searchCities } from "./geocode";
export { buildMockAqi, fetchAirQuality, openMeteoAqiProvider } from "./openMeteo";
export { fetchWaqiBackup } from "./waqiBackup";
