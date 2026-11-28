/**
 * Hydrates a compact 4-field LLM response into a full 3-section DailyPlan with deterministic swaps.
 */

import { MEDICAL_DISCLAIMER } from "@/constants/prompts";
import { computeSwapImpact, getDefaultSwapMetadata } from "@/lib/impact";
import { sanitizeNoInventedMetrics } from "@/lib/llm/parser";
import type {
  AqiData,
  DailyPlan,
  LifestyleProfile,
  LlmCompactPlan,
  PlanSection,
  SwapKind,
  SwapOption,
} from "@/types";

/**
 * Constructs a single quantified SwapOption using purely deterministic Impact Engine math.
 */
export function buildSwapOption(
  id: string,
  swapKind: SwapKind,
  profile: LifestyleProfile,
  aqi: AqiData,
  overrides?: { label?: string | null; from?: string | null; to?: string | null }
): SwapOption {
  const defaults = getDefaultSwapMetadata(swapKind, profile, aqi);
  const impact = computeSwapImpact(swapKind, profile, aqi);
  return {
    id,
    swapKind,
    label: overrides?.label?.trim() || defaults.label,
    from: overrides?.from?.trim() || defaults.from,
    to: overrides?.to?.trim() || defaults.to,
    impact,
  };
}

/**
 * Combines compact Zod-validated LLM prose with deterministic hourly timing and Impact Engine swaps.
 */
export function hydrateCompactPlanFromLlm(params: {
  compact: LlmCompactPlan;
  profile: LifestyleProfile;
  aqi: AqiData;
  provider: string;
  model: string;
  repairRetried: boolean;
  latencyMs: number;
}): DailyPlan {
  const { compact, profile, aqi, provider, model, repairRetried, latencyMs } = params;
  const winStr = `${aqi.bestWindow.startLabel}–${aqi.bestWindow.endLabel}`;
  const cleanSummary = sanitizeNoInventedMetrics(compact.summary).replace(/\bBestWindow\b/gi, winStr);
  const cleanOutdoor = sanitizeNoInventedMetrics(compact.outdoor).replace(/\bBestWindow\b/gi, winStr);
  const cleanIndoor = sanitizeNoInventedMetrics(compact.indoor).replace(/\bBestWindow\b/gi, winStr);
  const cleanSwapNote = sanitizeNoInventedMetrics(compact.swapNote).replace(/\bBestWindow\b/gi, winStr);

  const primaryCommuteSwap: SwapKind =
    profile.commute.mode === "car"
      ? "car_to_metro"
      : profile.commute.mode === "bike"
        ? "bike_to_metro"
        : "batch_errands";

  const thirdSwap: SwapKind =
    profile.household.kids > 0 ? "carpool_school_run" : "batch_errands";

  const commuteMeta = getDefaultSwapMetadata(primaryCommuteSwap, profile, aqi);
  const thirdMeta = getDefaultSwapMetadata(thirdSwap, profile, aqi);

  const sections: PlanSection[] = [
    {
      id: "routine",
      title: "1. Low-Emission Daily Routine & Outdoor Windows",
      subtitle: `Timed to ${aqi.city}'s hourly PM2.5 curve (cleanest daytime window ${winStr})`,
      items: [
        {
          id: "r1",
          title: `Keep outdoor time inside ${winStr}`,
          timeWindow: winStr,
          action: cleanOutdoor,
          why: `Instantaneous PM2.5 drops to ~${aqi.bestWindow.avgPm25} µg/m³ during ${winStr}, vs peak ${aqi.peakWindow.pm25} µg/m³ at ${aqi.peakWindow.hourLabel}.`,
          swaps: [buildSwapOption("r1-shift-swap", "shift_outdoor_window", profile, aqi)],
        },
        {
          id: "r2",
          title: `Evening inversion protection before ${aqi.peakWindow.hourLabel}`,
          timeWindow: "After 17:00",
          action:
            profile.household.kids > 0 || profile.household.elderly || profile.household.respiratory
              ? "Move kids and vulnerable family members indoors before dusk; require fitted N95/KF94 masks for any essential outdoor trip."
              : "Shift evening exercise indoors and wear a fitted N95/KF94 mask if commuting near traffic corridors.",
          why: `${aqi.city} PM2.5 peaks around ${aqi.peakWindow.hourLabel} (${aqi.peakWindow.pm25} µg/m³, US AQI ${aqi.peakWindow.aqi}) as evening inversion traps emissions.`,
        },
      ],
    },
    {
      id: "indoor",
      title: "2. Indoor Air Quality Hacks",
      subtitle: `Tailored to your ${profile.home.type} (${profile.home.windows} windows, ${profile.home.purifier ? "HEPA purifier available" : "no commercial purifier"})`,
      items: [
        {
          id: "i1",
          title: profile.home.purifier
            ? "Optimize your HEPA purifier & bedroom clean zone"
            : "DIY box-fan + MERV-13/HEPA clean-air hack",
          action: cleanIndoor,
          why: `Outdoor PM2.5 is ${aqi.pm25} µg/m³ and enters ${profile.home.windows} ${profile.home.type} windows without active indoor filtration.`,
          swaps: profile.home.purifier
            ? undefined
            : [buildSwapOption("i1-boxfan-swap", "box_fan_hepa_hack", profile, aqi)],
        },
        {
          id: "i2",
          title: "Wet-mop at noon, seal gaps & avoid indoor smoke",
          action: `Wet-mop floors instead of dry sweeping, seal ${profile.home.windows === "drafty" ? "drafty window and door gaps with weatherstripping or damp rolled towels" : "balcony thresholds"}, and skip incense, candles, or mosquito coils.`,
          why: `Dry sweeping re-suspends coarse PM10 (${aqi.pm10} µg/m³) while indoor combustion spikes fine PM2.5 in closed rooms.`,
        },
      ],
    },
    {
      id: "swaps",
      title: "3. Sustainable Swaps (Toggle to Calculate Impact)",
      subtitle: "Every number below is computed deterministically by the SmogWise Impact Engine",
      items: [
        {
          id: "s1",
          title: commuteMeta.label,
          action: cleanSwapNote,
          why: `Tailpipe traffic is a direct driver of urban NO₂ (${aqi.no2} µg/m³) and commuter PM2.5 inhalation.`,
          swaps: [buildSwapOption("s1-commute-swap", primaryCommuteSwap, profile, aqi)],
        },
        {
          id: "s2",
          title: "Switch to covered one-pot or induction meals tonight",
          action:
            "Cook covered pressure-cooker or one-pot meals with exhaust ventilation running instead of high-heat open frying.",
          why: `Open-pan frying spikes indoor PM2.5 sharply when windows must stay closed during US AQI ${aqi.aqiUS} conditions.`,
          swaps: [buildSwapOption("s2-cooking-swap", "one_pot_cooking", profile, aqi)],
        },
        {
          id: "s3",
          title: thirdMeta.label,
          action:
            thirdSwap === "carpool_school_run"
              ? "Coordinate alternate-day school drop-offs with one neighboring family and turn off engines while waiting at school gates."
              : "Combine pharmacy, grocery, and parcel pickups into one consolidated trip instead of multiple short drives.",
          why: "Eliminating short cold-start car trips lowers neighborhood PM2.5 and NO₂ right where families walk.",
          swaps: [buildSwapOption("s3-third-swap", thirdSwap, profile, aqi)],
        },
      ],
    },
  ];

  return {
    id: `plan-${Date.now()}`,
    generatedAt: new Date().toISOString(),
    provider,
    model,
    isFallbackPlan: false,
    summary: cleanSummary,
    sections,
    disclaimer: MEDICAL_DISCLAIMER,
    dataCitation: `Based on ${aqi.sourceLabel} for ${aqi.city}: US AQI ${aqi.aqiUS}, PM2.5 ${aqi.pm25} µg/m³ (measured ${aqi.timestamp}).`,
    repairRetried,
    latencyMs,
  };
}
