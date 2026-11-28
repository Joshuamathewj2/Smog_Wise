/**
 * Clearly labeled deterministic fallback plan used only when every configured LLM fails or times out.
 */

import { getDefaultSwapMetadata } from "@/lib/impact";
import type { AqiData, DailyPlan, LifestyleProfile, LlmPlanRaw, SwapKind } from "@/types";
import { hydratePlanFromLlm } from "./hydrateRaw";

/**
 * Generates a rule-based DailyPlan grounded in live AQI telemetry and explicitly marked isFallbackPlan: true.
 */
export function buildDeterministicFallbackPlan(
  profile: LifestyleProfile,
  aqi: AqiData,
  reason: string,
  latencyMs: number
): DailyPlan {
  const hasSensitive =
    profile.household.kids > 0 || profile.household.elderly || profile.household.respiratory;
  const primaryCommuteSwap: SwapKind =
    profile.commute.mode === "car"
      ? "car_to_metro"
      : profile.commute.mode === "bike"
        ? "bike_to_metro"
        : "batch_errands";

  const winStr = `${aqi.bestWindow.startLabel}–${aqi.bestWindow.endLabel}`;

  const raw: LlmPlanRaw = {
    summary: `${aqi.city} is currently at US AQI ${aqi.aqiUS} (${aqi.category.label}, ${aqi.trend}). Keep outdoor activity inside the ${winStr} cleaner window (avg AQI ${aqi.bestWindow.avgAqi}) and avoid peak smog around ${aqi.peakWindow.hourLabel}.`,
    routine: [
      {
        id: "r1",
        title: `Schedule outdoor errands & play during ${winStr}`,
        timeWindow: winStr,
        action: hasSensitive
          ? `Keep outdoor time for kids/vulnerable members brief and inside ${winStr}; wear fitted N95/KF94 masks whenever AQI exceeds 150.`
          : `Cluster walks and outdoor chores inside ${winStr} when dispersion improves.`,
        why: `Forecast AQI dips to ~${aqi.bestWindow.avgAqi} vs peak ${aqi.peakWindow.aqi} at ${aqi.peakWindow.hourLabel}.`,
        swapKind: "shift_outdoor_window",
      },
      {
        id: "r2",
        title: `Switch to indoor evening mode before ${aqi.peakWindow.hourLabel}`,
        timeWindow: "After 17:00",
        action:
          "Close exterior doors before evening temperature inversion traps traffic PM2.5; shift exercise indoors.",
        why: `Evening AQI trends ${aqi.trend} toward ${aqi.peakWindow.aqi} (PM2.5 ${aqi.peakWindow.pm25} µg/m³).`,
        swapKind: null,
      },
    ],
    indoor: [
      {
        id: "i1",
        title: profile.home.purifier
          ? "Run HEPA purifier on medium-high in bedrooms before bedtime"
          : "Build a low-cost DIY box-fan + MERV-13/HEPA filter",
        action: profile.home.purifier
          ? `Close bedroom doors in your ${profile.home.type} and run your purifier continuously during evening peak hours; check pre-filter dust weekly.`
          : `Tape a MERV-13 or HEPA replacement panel tightly to the intake side of a standard box fan for evening bedroom filtration (${profile.budget} budget friendly).`,
        why: `Outdoor PM2.5 is ${aqi.pm25} µg/m³ and infiltrates ${profile.home.windows} windows rapidly without active filtration.`,
        swapKind: profile.home.purifier ? null : "box_fan_hepa_hack",
      },
      {
        id: "i2",
        title: "Wet-mop instead of dry sweeping + seal drafty window gaps",
        action: `Use a damp cloth/mop around noon and place rolled damp towels or weatherstripping along ${profile.home.windows === "drafty" ? "drafty window/door edges" : "balcony door thresholds"}. Avoid incense, candles, and mosquito coils indoors.`,
        why: `Dry sweeping re-suspends settled PM10 (${aqi.pm10} µg/m³) and indoor combustion spikes PM2.5 sharply.`,
        swapKind: null,
      },
    ],
    swaps: [
      {
        id: "s1",
        title: getDefaultSwapMetadata(primaryCommuteSwap, profile, aqi).label,
        action:
          profile.commute.mode === "car" || profile.commute.mode === "bike"
            ? `Switch your ${profile.commute.oneWayKm} km one-way ${profile.commute.mode} commute to filtered public metro/transit today.`
            : "Combine grocery and pharmacy stops into one consolidated trip to avoid extra neighborhood vehicle emissions.",
        why: `Cutting tailpipe trips lowers both neighborhood NO₂ (${aqi.no2} µg/m³) and your family's direct road-corridor PM2.5 dose.`,
        swapKind: primaryCommuteSwap,
      },
      {
        id: "s2",
        title: "Cook covered one-pot or electric-kettle/induction meals",
        action:
          "Use pressure cookers or covered pots with kitchen exhaust on during cooking instead of high-heat open frying.",
        why: `High-heat frying spikes kitchen PM2.5 when windows must stay closed during AQI ${aqi.aqiUS} episodes.`,
        swapKind: "one_pot_cooking",
      },
      {
        id: "s3",
        title:
          profile.household.kids > 0
            ? "Share school drop-off via a 2-family colony carpool"
            : "Batch errands & deliveries onto one day",
        action:
          profile.household.kids > 0
            ? "Coordinate with one neighboring family for alternate-day school runs and minimize idling at school gates."
            : "Group mid-week errands and deliveries to eliminate extra short cold-start trips.",
        why: "Short cold-start trips emit disproportionately high particulates right where families walk.",
        swapKind: profile.household.kids > 0 ? "carpool_school_run" : "batch_errands",
      },
    ],
  };

  const plan = hydratePlanFromLlm({
    raw,
    profile,
    aqi,
    provider: "fallback-template",
    model: "deterministic-rules-v1",
    repairRetried: false,
    latencyMs,
  });

  return {
    ...plan,
    isFallbackPlan: true,
    fallbackNotice: `Labeled Fallback Template: Live LLM unavailable (${reason}). Showing deterministic air-quality plan grounded in live ${aqi.sourceLabel} data.`,
  };
}
