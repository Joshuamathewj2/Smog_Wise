/**
 * Deterministic Impact Engine domain types.
 */

export type CommuteMode = "car" | "bike" | "bus" | "metro" | "walk" | "cycle" | "wfh";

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

export interface SwapMetadata {
  label: string;
  from: string;
  to: string;
}

export interface ImpactTotals {
  pm25AvoidedUg: number;
  outdoorMinSaved: number;
  co2SavedKg: number;
  moneySavedInr: number;
  activeCount: number;
}
