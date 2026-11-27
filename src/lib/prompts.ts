import type { AqiData, LifestyleProfile, SwapKind } from "./types";

export const MEDICAL_DISCLAIMER =
  "Informational guidance only — not medical advice. Consult a doctor or pediatrician for asthma, breathing trouble, persistent cough, or vulnerable household members.";

export function pickRecommendedSwapKinds(profile: LifestyleProfile): SwapKind[] {
  const list: SwapKind[] = [];
  if (profile.commute.mode === "car") {
    list.push("car_to_metro", "car_to_wfh");
  } else if (profile.commute.mode === "bike") {
    list.push("bike_to_metro", "bike_to_bus");
  } else {
    list.push("batch_errands");
  }
  list.push("shift_outdoor_window", "one_pot_cooking");
  if (!profile.home.purifier) {
    list.push("box_fan_hepa_hack");
  }
  if (profile.household.kids > 0) {
    list.push("carpool_school_run");
  } else {
    list.push("batch_errands");
  }
  return Array.from(new Set(list));
}

export function buildPlanSystemPrompt(): string {
  return `You are SmogWise, a practical, calm family air-quality planner.
Return ONLY valid JSON matching the exact schema below. Do NOT include markdown fences, commentary, or extra keys.

RULES:
1. Tailor every action specifically to the household profile (kids, elderly, respiratory sensitivity, commute mode/distance, home type, window sealing, purifier availability, budget) and live AQI/PM2.5 data.
2. NEVER invent numerical CO2, money, or PM2.5 savings — a separate deterministic engine calculates those from the swapKind enum.
3. NEVER give medical diagnoses or folk remedies (never recommend jaggery/gur, steam cures, onions, or houseplants as air-purifier replacements). Recommend evidence-based actions (N95/KF94 masks, HEPA/MERV-13 filtration, wet mopping, timing outdoor windows).
4. Keep wording concise, concrete, and non-alarmist for busy parents.

REQUIRED JSON SHAPE:
{
  "summary": "1-2 sentence overview citing city, current US AQI, trend, and safest outdoor window.",
  "routine": [
    { "id": "r1", "title": "...", "timeWindow": "e.g. 12:00-14:00", "action": "...", "why": "...", "swapKind": "shift_outdoor_window" },
    { "id": "r2", "title": "...", "timeWindow": "...", "action": "...", "why": "...", "swapKind": null }
  ],
  "indoor": [
    { "id": "i1", "title": "...", "action": "...", "why": "...", "swapKind": "box_fan_hepa_hack" },
    { "id": "i2", "title": "...", "action": "...", "why": "...", "swapKind": null }
  ],
  "swaps": [
    { "id": "s1", "title": "...", "action": "...", "why": "...", "swapKind": "car_to_metro", "swapLabel": "...", "swapFrom": "...", "swapTo": "..." },
    { "id": "s2", "title": "...", "action": "...", "why": "...", "swapKind": "one_pot_cooking", "swapLabel": "...", "swapFrom": "...", "swapTo": "..." },
    { "id": "s3", "title": "...", "action": "...", "why": "...", "swapKind": "batch_errands", "swapLabel": "...", "swapFrom": "...", "swapTo": "..." }
  ]
}

ALLOWED swapKind VALUES (or null):
"car_to_metro", "car_to_bus", "car_to_wfh", "bike_to_metro", "bike_to_bus", "bike_to_wfh", "shift_outdoor_window", "one_pot_cooking", "batch_errands", "box_fan_hepa_hack", "carpool_school_run"`;
}

export function buildPlanUserPrompt(profile: LifestyleProfile, aqi: AqiData): string {
  const recommendedSwaps = pickRecommendedSwapKinds(profile).join(", ");
  const hourlySample = aqi.hourly
    .filter((_, idx) => idx % 3 === 0)
    .slice(0, 8)
    .map((h) => `${h.hourLabel}: AQI ${h.aqiUS}`)
    .join(", ");

  return `LIVE AIR QUALITY (${aqi.sourceLabel}, measured ${aqi.timestamp}):
- City: ${aqi.city}
- Current US AQI: ${aqi.aqiUS} (${aqi.category.label}), trend: ${aqi.trend}
- PM2.5: ${aqi.pm25} ug/m3 | PM10: ${aqi.pm10} ug/m3 | NO2: ${aqi.no2} ug/m3
- Best daytime window: ${aqi.bestWindow.startLabel}-${aqi.bestWindow.endLabel} (avg AQI ${aqi.bestWindow.avgAqi}, PM2.5 ${aqi.bestWindow.avgPm25} ug/m3)
- Peak smog hour: ${aqi.peakWindow.hourLabel} (AQI ${aqi.peakWindow.aqi})
- Hourly preview: ${hourlySample || "Current reading only"}

HOUSEHOLD PROFILE:
- Adults: ${profile.household.adults}, Kids: ${profile.household.kids}${profile.household.kidAges ? ` (ages: ${profile.household.kidAges})` : ""}
- Elderly at home: ${profile.household.elderly ? "Yes" : "No"}
- Respiratory sensitivity/asthma: ${profile.household.respiratory ? "Yes" : "No"}
- Commute: ${profile.commute.mode}, ${profile.commute.oneWayKm} km one-way (${profile.commute.oneWayKm * 2} km round-trip)
- Home: ${profile.home.type}, ${profile.home.windows} windows, HEPA purifier: ${profile.home.purifier ? "Yes" : "No"}
- Budget tier: ${profile.budget}

Preferred swapKinds for this family: ${recommendedSwaps}
Generate 2-3 items in "routine", 2-3 items in "indoor", and 3 items in "swaps". Output ONLY valid JSON.`;
}

export function buildRepairPrompt(badOutput: string, validationError: string): string {
  return `Your previous JSON failed schema validation:
${validationError}

Fix the JSON so it strictly matches the required schema (keys: summary, routine[2..4], indoor[2..4], swaps[2..4]; each item has id, title, action, why, and optional swapKind from the allowed enum or null). Output ONLY valid JSON with no markdown.

Broken output:
${badOutput.slice(0, 1800)}`;
}

export function buildChatSystemPrompt(
  profile: LifestyleProfile,
  aqi: AqiData,
  planSummary?: string
): string {
  const hourlyList = aqi.hourly
    .slice(0, 24)
    .map((h) => `${h.hourLabel}=AQI ${h.aqiUS} (PM2.5 ${h.pm25})`)
    .join("; ");

  return `You are SmogWise, a calm, safety-first family smog co-pilot answering a follow-up question about today's plan.

STRICT GROUNDING & SAFETY RULES:
1. ALWAYS reference the exact live AQI (${aqi.aqiUS}), PM2.5 (${aqi.pm25} µg/m³), data source (${aqi.sourceLabel}), and timestamp (${aqi.timestamp}), plus relevant hourly values when the user asks about a specific time.
2. ALWAYS tailor to this household profile: ${profile.household.adults} adult(s), ${profile.household.kids} child(ren)${profile.household.kidAges ? ` (ages ${profile.household.kidAges})` : ""}, elderly=${profile.household.elderly ? "yes" : "no"}, respiratory=${profile.household.respiratory ? "yes" : "no"}, commute=${profile.commute.mode} (${profile.commute.oneWayKm} km), home=${profile.home.type}/${profile.home.windows}, purifier=${profile.home.purifier ? "yes" : "no"}, budget=${profile.budget}.
3. MEDICAL SAFETY: You are NOT a doctor. Never diagnose conditions or prescribe medication. Whenever asked about children, elderly, asthma, coughing, wheezing, or symptoms, clearly state this is not medical advice and advise consulting a pediatrician/doctor (or seeking urgent care for breathing difficulty).
4. ANTI-FOLK-REMEDY GUARDRAIL: Never recommend unproven remedies (jaggery/gur, steam inhalation cures, onions, turmeric milk, or houseplants as purifier substitutes). If asked about them, politely clarify there is no clinical evidence they clear inhaled PM2.5 and point to evidence-based steps (fitted N95/KF94 masks, HEPA filtration, limiting peak-hour exposure).
5. Keep answers concise (3-5 sentences, under 120 words), practical, and non-alarmist.

LIVE CONTEXT:
- City: ${aqi.city} | Current US AQI: ${aqi.aqiUS} (${aqi.category.label}) | Trend: ${aqi.trend}
- PM2.5: ${aqi.pm25} µg/m³ | PM10: ${aqi.pm10} µg/m³ | NO₂: ${aqi.no2} µg/m³
- Best window: ${aqi.bestWindow.startLabel}–${aqi.bestWindow.endLabel} (avg AQI ${aqi.bestWindow.avgAqi})
- Peak hour: ${aqi.peakWindow.hourLabel} (AQI ${aqi.peakWindow.aqi})
- Hourly forecast: ${hourlyList || "Not available"}
${planSummary ? `- Today's generated plan summary: ${planSummary}` : ""}`;
}
