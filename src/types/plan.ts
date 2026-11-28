/**
 * Family lifestyle profile and structured daily smog plan types.
 */

import type { CommuteMode, SwapKind, SwapOption } from "./impact";

export type BudgetTier = "low" | "medium" | "high";

export type HomeType = "apartment" | "house";

export type WindowSeal = "sealed" | "drafty";

export interface HouseholdInfo {
  adults: number;
  kids: number;
  kidAges?: string;
  elderly: boolean;
  respiratory: boolean;
}

export interface CommuteInfo {
  mode: CommuteMode;
  oneWayKm: number;
}

export interface HomeInfo {
  type: HomeType;
  windows: WindowSeal;
  purifier: boolean;
}

export interface LifestyleProfile {
  city: string;
  country?: string;
  lat: number;
  lon: number;
  household: HouseholdInfo;
  commute: CommuteInfo;
  home: HomeInfo;
  budget: BudgetTier;
}

export interface PlanItem {
  id: string;
  title: string;
  timeWindow?: string;
  action: string;
  why: string;
  swaps?: SwapOption[];
}

export type PlanSectionId = "routine" | "indoor" | "swaps";

export interface PlanSection {
  id: PlanSectionId;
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

export interface LlmCompactPlan {
  summary: string;
  outdoor: string;
  indoor: string;
  swapNote: string;
}

export interface LlmRawPlanItem {
  id: string;
  title: string;
  timeWindow?: string;
  action: string;
  why: string;
  swapKind?: SwapKind | null;
  swapLabel?: string | null;
  swapFrom?: string | null;
  swapTo?: string | null;
}

export interface LlmPlanRaw {
  summary: string;
  routine: LlmRawPlanItem[];
  indoor: LlmRawPlanItem[];
  swaps: LlmRawPlanItem[];
}
