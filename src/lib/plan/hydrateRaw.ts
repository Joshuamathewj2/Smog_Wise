/**
 * Hydrates a full 3-section LlmPlanRaw object with deterministic swaps and primary commute guarantees.
 */

import { MEDICAL_DISCLAIMER } from "@/constants/prompts";
import { getDefaultSwapMetadata } from "@/lib/impact";
import type {
  AqiData,
  DailyPlan,
  LifestyleProfile,
  LlmPlanRaw,
  PlanItem,
  PlanSection,
  SwapKind,
  SwapOption,
} from "@/types";
import { buildSwapOption } from "./hydrateCompact";

function hydrateItems(
  rawItems: LlmPlanRaw["routine"],
  profile: LifestyleProfile,
  aqi: AqiData
): PlanItem[] {
  return rawItems.map((item, idx) => {
    const swaps: SwapOption[] = [];
    if (item.swapKind) {
      swaps.push(
        buildSwapOption(`${item.id || idx}-swap`, item.swapKind, profile, aqi, {
          label: item.swapLabel,
          from: item.swapFrom,
          to: item.swapTo,
        })
      );
    }
    return {
      id: item.id || `item-${idx + 1}`,
      title: item.title,
      timeWindow: item.timeWindow,
      action: item.action,
      why: item.why,
      swaps: swaps.length > 0 ? swaps : undefined,
    };
  });
}

function ensurePrimaryCommuteSwap(
  sections: PlanSection[],
  profile: LifestyleProfile,
  aqi: AqiData
): PlanSection[] {
  const swapsSection = sections.find((s) => s.id === "swaps");
  if (!swapsSection) return sections;

  const existingKinds = new Set<SwapKind>();
  for (const s of sections) {
    for (const item of s.items) {
      for (const sw of item.swaps ?? []) {
        existingKinds.add(sw.swapKind);
      }
    }
  }

  const preferredPool: SwapKind[] =
    profile.commute.mode === "car"
      ? ["car_to_metro", "one_pot_cooking", "batch_errands", "car_to_wfh"]
      : profile.commute.mode === "bike"
        ? ["bike_to_metro", "one_pot_cooking", "batch_errands", "bike_to_wfh"]
        : ["shift_outdoor_window", "one_pot_cooking", "batch_errands", "carpool_school_run"];

  let poolIdx = 0;
  for (const item of swapsSection.items) {
    if (!item.swaps || item.swaps.length === 0) {
      while (poolIdx < preferredPool.length && existingKinds.has(preferredPool[poolIdx])) {
        poolIdx++;
      }
      const chosen = preferredPool[poolIdx] ?? "batch_errands";
      existingKinds.add(chosen);
      item.swaps = [buildSwapOption(`${item.id}-det-swap`, chosen, profile, aqi)];
    }
  }

  const signatureSwap: SwapKind | null =
    profile.commute.mode === "car"
      ? "car_to_metro"
      : profile.commute.mode === "bike"
        ? "bike_to_metro"
        : null;

  if (signatureSwap && !existingKinds.has(signatureSwap)) {
    const meta = getDefaultSwapMetadata(signatureSwap, profile, aqi);
    swapsSection.items.unshift({
      id: "s-commute-primary",
      title: meta.label,
      action: `Take the metro instead of your ${profile.commute.oneWayKm} km ${profile.commute.mode} commute today to cut both tailpipe emissions and road-corridor PM2.5 exposure.`,
      why: `At AQI ${aqi.aqiUS} (PM2.5 ${aqi.pm25} µg/m³), shifting off congested roads protects respiratory health while lowering household fuel spend.`,
      swaps: [buildSwapOption("s-commute-primary-swap", signatureSwap, profile, aqi)],
    });
  }

  return sections;
}

/**
 * Hydrates a raw 3-section plan structure into a verified DailyPlan with deterministic impact data.
 */
export function hydratePlanFromLlm(params: {
  raw: LlmPlanRaw;
  profile: LifestyleProfile;
  aqi: AqiData;
  provider: string;
  model: string;
  repairRetried: boolean;
  latencyMs: number;
}): DailyPlan {
  const { raw, profile, aqi, provider, model, repairRetried, latencyMs } = params;

  const sections: PlanSection[] = [
    {
      id: "routine",
      title: "1. Low-Emission Daily Routine & Outdoor Windows",
      subtitle: `Timed to ${aqi.city}'s hourly AQI curve (best window ${aqi.bestWindow.startLabel}–${aqi.bestWindow.endLabel})`,
      items: hydrateItems(raw.routine, profile, aqi),
    },
    {
      id: "indoor",
      title: "2. Indoor Air Quality Hacks",
      subtitle: `Tailored to your ${profile.home.type} (${profile.home.windows} windows, ${profile.home.purifier ? "purifier on hand" : "no commercial purifier"})`,
      items: hydrateItems(raw.indoor, profile, aqi),
    },
    {
      id: "swaps",
      title: "3. Sustainable Swaps (Toggle to Calculate Impact)",
      subtitle: "Every number below is computed deterministically by the SmogWise Impact Engine",
      items: hydrateItems(raw.swaps, profile, aqi),
    },
  ];

  const enrichedSections = ensurePrimaryCommuteSwap(sections, profile, aqi);

  return {
    id: `plan-${Date.now()}`,
    generatedAt: new Date().toISOString(),
    provider,
    model,
    isFallbackPlan: false,
    summary: raw.summary,
    sections: enrichedSections,
    disclaimer: MEDICAL_DISCLAIMER,
    dataCitation: `Based on ${aqi.sourceLabel} for ${aqi.city}: US AQI ${aqi.aqiUS}, PM2.5 ${aqi.pm25} µg/m³ (measured ${aqi.timestamp}).`,
    repairRetried,
    latencyMs,
  };
}
