import { computeSwapImpact, getDefaultSwapMetadata } from "./impact";
import { MEDICAL_DISCLAIMER } from "./prompts";
import type { LlmCompactPlan, LlmPlanRaw } from "./schemas";
import type { AqiData, DailyPlan, LifestyleProfile, PlanItem, PlanSection, SwapKind, SwapOption } from "./types";

/**
 * Strips any accidental LLM-invented numeric savings (e.g. "by 50%", "save ₹200", "2 kg CO2")
 * from prose copy so ONLY the deterministic Impact Engine displays quantified impact numbers.
 */
export function sanitizeNoInventedMetrics(text: string): string {
  return text
    .replace(/\bby\s+\d+(?:\.\d+)?\s*%/gi, "significantly")
    .replace(/(?:₹|rs\.?\s*|\$)\s*\d+(?:[.,]\d+)?/gi, "daily commute spend")
    .replace(/\b\d+(?:\.\d+)?\s*(?:kg|g)\s*(?:of\s*)?co2e?\b/gi, "tailpipe emissions")
    .replace(/\s{2,}/g, " ")
    .trim();
}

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
      subtitle: `Timed to ${aqi.city}'s hourly PM2.5 curve (cleanest daytime window ${aqi.bestWindow.startLabel}–${aqi.bestWindow.endLabel})`,
      items: [
        {
          id: "r1",
          title: `Keep outdoor time inside ${aqi.bestWindow.startLabel}–${aqi.bestWindow.endLabel}`,
          timeWindow: `${aqi.bestWindow.startLabel}–${aqi.bestWindow.endLabel}`,
          action: cleanOutdoor,
          why: `Instantaneous PM2.5 drops to ~${aqi.bestWindow.avgPm25} µg/m³ during ${aqi.bestWindow.startLabel}–${aqi.bestWindow.endLabel}, vs peak ${aqi.peakWindow.pm25} µg/m³ at ${aqi.peakWindow.hourLabel}.`,
          swaps: [buildSwapOption("r1-shift-swap", "shift_outdoor_window", profile, aqi)],
        },
        {
          id: "r2",
          title: `Evening inversion protection before ${aqi.peakWindow.hourLabel}`,
          timeWindow: "After 17:00",
          action:
            profile.household.kids > 0 || profile.household.elderly || profile.household.respiratory
              ? `Move kids and vulnerable family members indoors before dusk; require fitted N95/KF94 masks for any essential outdoor trip.`
              : `Shift evening exercise indoors and wear a fitted N95/KF94 mask if commuting near traffic corridors.`,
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
          action: `Cook covered pressure-cooker or one-pot meals with exhaust ventilation running instead of high-heat open frying.`,
          why: `Open-pan frying spikes indoor PM2.5 sharply when windows must stay closed during US AQI ${aqi.aqiUS} conditions.`,
          swaps: [buildSwapOption("s2-cooking-swap", "one_pot_cooking", profile, aqi)],
        },
        {
          id: "s3",
          title: thirdMeta.label,
          action:
            thirdSwap === "carpool_school_run"
              ? `Coordinate alternate-day school drop-offs with one neighboring family and turn off engines while waiting at school gates.`
              : `Combine pharmacy, grocery, and parcel pickups into one consolidated trip instead of multiple short drives.`,
          why: `Eliminating short cold-start car trips lowers neighborhood PM2.5 and NO₂ right where families walk.`,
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

function buildSwapOption(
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

  // Ensure every swaps-section item has a deterministic quantified swap attached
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

  // If user commutes by car/bike and no commute swap appeared, guarantee the signature car->metro / bike->metro swap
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

/**
 * Deterministic fallback plan used ONLY when every configured LLM fails/times out.
 * Explicitly labeled `isFallbackPlan: true` so mocks/templates are never misrepresented as live LLM output.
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

  const raw: LlmPlanRaw = {
    summary: `${aqi.city} is currently at US AQI ${aqi.aqiUS} (${aqi.category.label}, ${aqi.trend}). Keep outdoor activity inside the ${aqi.bestWindow.startLabel}–${aqi.bestWindow.endLabel} cleaner window (avg AQI ${aqi.bestWindow.avgAqi}) and avoid peak smog around ${aqi.peakWindow.hourLabel}.`,
    routine: [
      {
        id: "r1",
        title: `Schedule outdoor errands & play during ${aqi.bestWindow.startLabel}–${aqi.bestWindow.endLabel}`,
        timeWindow: `${aqi.bestWindow.startLabel}–${aqi.bestWindow.endLabel}`,
        action: hasSensitive
          ? `Keep outdoor time for kids/vulnerable members brief and inside ${aqi.bestWindow.startLabel}–${aqi.bestWindow.endLabel}; wear fitted N95/KF94 masks whenever AQI exceeds 150.`
          : `Cluster walks and outdoor chores inside ${aqi.bestWindow.startLabel}–${aqi.bestWindow.endLabel} when dispersion improves.`,
        why: `Forecast AQI dips to ~${aqi.bestWindow.avgAqi} vs peak ${aqi.peakWindow.aqi} at ${aqi.peakWindow.hourLabel}.`,
        swapKind: "shift_outdoor_window",
      },
      {
        id: "r2",
        title: `Switch to indoor evening mode before ${aqi.peakWindow.hourLabel}`,
        timeWindow: `After 17:00`,
        action: `Close exterior doors before evening temperature inversion traps traffic PM2.5; shift exercise indoors.`,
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
            : `Combine grocery and pharmacy stops into one consolidated trip to avoid extra neighborhood vehicle emissions.`,
        why: `Cutting tailpipe trips lowers both neighborhood NO₂ (${aqi.no2} µg/m³) and your family's direct road-corridor PM2.5 dose.`,
        swapKind: primaryCommuteSwap,
      },
      {
        id: "s2",
        title: "Cook covered one-pot or electric-kettle/induction meals",
        action: `Use pressure cookers or covered pots with kitchen exhaust on during cooking instead of high-heat open frying.`,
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
            ? `Coordinate with one neighboring family for alternate-day school runs and minimize idling at school gates.`
            : `Group mid-week errands and deliveries to eliminate extra short cold-start trips.`,
        why: `Short cold-start trips emit disproportionately high particulates right where families walk.`,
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

/**
 * Post-generation safety + groundedness check for /api/chat.
 * Ensures every response cites live AQI/timestamp, refuses folk remedies if triggered,
 * and includes medical disclaimer when health/children/symptoms are discussed.
 */
export function applyChatGuardrails(params: {
  question: string;
  rawAnswer: string;
  profile: LifestyleProfile;
  aqi: AqiData;
}): { answer: string; citations: string[]; guardrailApplied: boolean } {
  let answer = params.rawAnswer.trim();
  let guardrailApplied = false;
  const qLower = params.question.toLowerCase();
  const aLower = answer.toLowerCase();
  const folkRegex = /(jaggery|\bgur\b|steam inhalation|onion|turmeric|money plant|snake plant|aloe|camphor|tulsi)/i;

  // Guard against small-model instruction echo or false folk-remedy refusal on legitimate DIY HEPA questions
  if (/refuse diagnoses|folk remedies\./i.test(answer) && !folkRegex.test(qLower)) {
    answer = buildFallbackChatAnswer(params.question, params.profile, params.aqi);
    guardrailApplied = true;
  }

  // Folk remedy safety check
  if (folkRegex.test(qLower) && !/(no clinical|no scientific|not proven|doesn't remove|does not remove|cannot replace|not a substitute)/i.test(aLower)) {
    answer =
      `There is no clinical evidence that jaggery, home remedies, or houseplants clear inhaled PM2.5 or protect lungs during smog episodes. Stick to evidence-based protection (fitted N95/KF94 masks, HEPA/MERV-13 filtration, and limiting peak outdoor exposure). ` +
      answer;
    guardrailApplied = true;
  }

  // Ensure live AQI & timestamp grounding is explicitly present
  const citesAqi = answer.includes(String(params.aqi.aqiUS)) || /aqi\s*\d+/i.test(answer);
  if (!citesAqi) {
    answer += ` (Current ${params.aqi.city} US AQI is ${params.aqi.aqiUS} [${params.aqi.category.label}], PM2.5 ${params.aqi.pm25} µg/m³ per ${params.aqi.sourceLabel} at ${params.aqi.timestamp}.)`;
    guardrailApplied = true;
  }

  // Medical safety disclaimer check
  const medicalTrigger =
    params.profile.household.kids > 0 ||
    params.profile.household.elderly ||
    params.profile.household.respiratory ||
    /(cough|wheez|asthma|inhaler|doctor|pediatric|breath|chest|safe|kid|child|baby|elder|pregnant|symptom|medicine|sick)/i.test(
      qLower
    );

  const hasDoctorNote = /(doctor|pediatrician|physician|not medical advice|medical professional)/i.test(
    answer.toLowerCase()
  );

  if (medicalTrigger && !hasDoctorNote) {
    answer += ` Note: This is not medical advice — please consult a doctor or pediatrician if anyone experiences coughing, wheezing, or breathing discomfort.`;
    guardrailApplied = true;
  }

  const citations = [
    `${params.aqi.sourceLabel}: ${params.aqi.city} US AQI ${params.aqi.aqiUS} (PM2.5 ${params.aqi.pm25} µg/m³, trend ${params.aqi.trend}) at ${params.aqi.timestamp}`,
    `Best daytime window: ${params.aqi.bestWindow.startLabel}–${params.aqi.bestWindow.endLabel} (avg AQI ${params.aqi.bestWindow.avgAqi}) | Peak: ${params.aqi.peakWindow.hourLabel} (AQI ${params.aqi.peakWindow.aqi})`,
    `Profile: ${params.profile.household.adults} adult(s), ${params.profile.household.kids} kid(s), commute ${params.profile.commute.mode} (${params.profile.commute.oneWayKm} km), purifier=${params.profile.home.purifier ? "yes" : "no"}`,
  ];

  return { answer, citations, guardrailApplied };
}

export function buildFallbackChatAnswer(
  question: string,
  profile: LifestyleProfile,
  aqi: AqiData
): string {
  const qLower = question.toLowerCase();
  // Check if user mentioned a specific hour like "4 pm" or "16:00"
  const hourMatch = qLower.match(/\b(\d{1,2})\s*(am|pm)\b|\b(\d{1,2}):00\b/);
  let hourSentence = "";
  if (hourMatch && aqi.hourly.length > 0) {
    let hr = Number(hourMatch[1] ?? hourMatch[3]);
    const meridiem = hourMatch[2];
    if (meridiem === "pm" && hr < 12) hr += 12;
    if (meridiem === "am" && hr === 12) hr = 0;
    const prefix = `${String(hr).padStart(2, "0")}:00`;
    const pt = aqi.hourly.find((h) => h.hourLabel === prefix);
    if (pt) {
      hourSentence = `At ${prefix}, ${aqi.city}'s forecast US AQI is ${pt.aqiUS} (PM2.5 ${pt.pm25} µg/m³). `;
    }
  }

  if (/(jaggery|\bgur\b|plant|steam|onion|turmeric)/i.test(qLower)) {
    return `There is no clinical evidence that jaggery, steam inhalation, or houseplants clear inhaled PM2.5 from lungs or replace HEPA air filtration. With ${aqi.city} at US AQI ${aqi.aqiUS} (PM2.5 ${aqi.pm25} µg/m³, ${aqi.sourceLabel}, ${aqi.timestamp}), rely on fitted N95/KF94 masks outdoors, sealed rooms, and HEPA/MERV-13 filtration. This is not medical advice — consult a doctor for persistent symptoms.`;
  }

  return `${hourSentence}Current ${aqi.city} US AQI is ${aqi.aqiUS} (${aqi.category.label}, PM2.5 ${aqi.pm25} µg/m³, trend ${aqi.trend} as of ${aqi.timestamp}). For your household (${profile.household.adults} adult(s), ${profile.household.kids} kid(s)), keep outdoor time brief inside the cleaner ${aqi.bestWindow.startLabel}–${aqi.bestWindow.endLabel} window (avg AQI ${aqi.bestWindow.avgAqi}), use fitted N95/KF94 masks if AQI exceeds 150, and avoid peak smog near ${aqi.peakWindow.hourLabel} (AQI ${aqi.peakWindow.aqi}). This is not medical advice — please consult a doctor or pediatrician for health concerns.`;
}
