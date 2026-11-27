export type CommuteMode = "car" | "bike" | "bus" | "metro" | "walk" | "cycle" | "wfh";

export type BudgetTier = "low" | "medium" | "high";

export type HomeType = "apartment" | "house";

export type WindowSeal = "sealed" | "drafty";

export interface LifestyleProfile {
  city: string;
  country?: string;
  lat: number;
  lon: number;
  household: {
    adults: number;
    kids: number;
    kidAges?: string;
    elderly: boolean;
    respiratory: boolean;
  };
  commute: {
    mode: CommuteMode;
    oneWayKm: number;
  };
  home: {
    type: HomeType;
    windows: WindowSeal;
    purifier: boolean;
  };
  budget: BudgetTier;
}

export interface CityResult {
  id: string;
  name: string;
  admin1?: string;
  country: string;
  lat: number;
  lon: number;
}

export interface HourlyAqiPoint {
  time: string; // ISO local datetime string from Open-Meteo e.g. "2026-11-27T14:00"
  hourLabel: string; // "14:00"
  aqiUS: number;
  pm25: number;
}

export type AqiTrend = "rising" | "falling" | "steady";

export type AqiSource = "open-meteo" | "waqi" | "mock-fallback";

export interface AqiData {
  city: string;
  lat: number;
  lon: number;
  aqiUS: number;
  pm25: number;
  pm10: number;
  no2: number;
  ozone?: number;
  category: {
    label: string;
    severity: "good" | "moderate" | "sensitive" | "unhealthy" | "very-unhealthy" | "hazardous";
    summary: string;
  };
  timestamp: string; // ISO-8601 UTC timestamp of measurement
  localTime?: string;
  fetchedAt: string; // ISO-8601 UTC timestamp when fetched
  timezone: string;
  source: AqiSource;
  sourceLabel: string;
  isFallback: boolean;
  fallbackReason?: string;
  trend: AqiTrend;
  bestWindow: {
    startLabel: string;
    endLabel: string;
    avgAqi: number;
    avgPm25: number;
  };
  peakWindow: {
    hourLabel: string;
    aqi: number;
    pm25: number;
  };
  hourly: HourlyAqiPoint[];
}

export type SwapKind =
  | "car_to_metro"
  | "car_to_bus"
  | "car_to_wfh"
  | "bike_to_metro"
  | "bike_to_bus"
  | "bike_to_wfh"
  | "shift_outdoor_window"
  | "one_pot_cooking"
  | "batch_errands"
  | "box_fan_hepa_hack"
  | "carpool_school_run";

export interface ImpactMetrics {
  pm25AvoidedUg: number;
  outdoorMinSaved: number;
  co2SavedKg: number;
  moneySavedInr: number;
  grossFuelSavedInr?: number;
  method: string;
  constantsUsed: string[];
  source: string;
  sensitivityNote: string;
}

export interface SwapOption {
  id: string;
  swapKind: SwapKind;
  label: string;
  from: string;
  to: string;
  impact: ImpactMetrics;
}

export interface PlanItem {
  id: string;
  title: string;
  timeWindow?: string;
  action: string;
  why: string;
  swaps?: SwapOption[];
}

export interface PlanSection {
  id: "routine" | "indoor" | "swaps";
  title: string;
  subtitle: string;
  items: PlanItem[];
}

export interface DailyPlan {
  id: string;
  generatedAt: string;
  provider: string;
  model: string;
  isFallbackPlan: boolean;
  fallbackNotice?: string;
  summary: string;
  sections: PlanSection[];
  disclaimer: string;
  dataCitation: string;
  repairRetried?: boolean;
  latencyMs?: number;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  citations?: string[];
  timestamp: string;
}

export interface ChatResponsePayload {
  answer: string;
  citations: string[];
  provider: string;
  model: string;
  isFallback: boolean;
  guardrailApplied: boolean;
  disclaimer: string;
}

export interface CommunityTip {
  id: string;
  colony: string;
  city: string;
  authorLabel: string;
  category: "carpool" | "indoor-hack" | "school-timing" | "errand-batch";
  tip: string;
  estimatedCo2SavedKg?: number;
  createdAt: string;
  isExample: boolean;
  upvotes: number;
}
