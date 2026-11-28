/**
 * Pure prompt builders for structured 3-part smog plans and grounded follow-up Q&A.
 */

import { CHAT_KEY_HOURS } from "@/constants/prompts";
import { fenceUntrustedInput, sanitizePromptInput } from "@/lib/security/sanitize";
import type { AqiData, LifestyleProfile } from "@/types";

/**
 * Returns the strict system prompt enforcing 4-field plain-English compact JSON output.
 */
export function buildCompactPlanSystemPrompt(): string {
  return `You are SmogWise, a calm family smog planner. Reply ONLY with 1-line JSON having EXACTLY 4 plain-English string fields: summary, outdoor, indoor, swapNote.
Rules:
- All 4 values MUST be short single strings (10-16 words each). NEVER use nested objects, arrays, markdown, underscores, folk remedies (jaggery/plants), or invented %/kg/rupee numbers.
- Copy the exact City, US AQI, and Cleanest window from the user input.
- If Purifier=NO recommend DIY box-fan MERV-13 filter; if Purifier=YES recommend running HEPA purifier.
Example: {"summary":"Pune US AQI 185 is unhealthy; plan brief trips during 13:00-15:00.","outdoor":"Keep kids indoors after dusk and wear fitted N95 masks during 13:00-15:00.","indoor":"Run a DIY box-fan MERV-13 filter tonight, wet-mop floors, and seal drafty gaps.","swapNote":"Taking metro instead of driving cuts road-corridor smog exposure and tailpipe emissions."}`;
}

/**
 * Builds the user-role context prompt combining live AQI data and the household profile.
 */
export function buildCompactPlanUserPrompt(profile: LifestyleProfile, aqi: AqiData): string {
  const safeCity = sanitizePromptInput(aqi.city, 120);
  const safeKidAges = profile.household.kidAges
    ? sanitizePromptInput(profile.household.kidAges, 60)
    : undefined;
  const kidsDesc =
    profile.household.kids > 0
      ? `${profile.household.kids} kid(s)${safeKidAges ? ` age ${safeKidAges}` : ""}`
      : "no kids";
  const vuln = [
    profile.household.elderly ? "elderly" : null,
    profile.household.respiratory ? "asthma" : null,
  ]
    .filter(Boolean)
    .join(", ");

  return `${safeCity} US AQI ${aqi.aqiUS} (${aqi.category.label}), PM2.5 ${aqi.pm25} ug/m3. Cleanest window: ${aqi.bestWindow.startLabel}-${aqi.bestWindow.endLabel} (PM2.5 ${aqi.bestWindow.avgPm25}). Peak: ${aqi.peakWindow.hourLabel}. Household: ${profile.household.adults} adults, ${kidsDesc}${vuln ? `, ${vuln}` : ""}. Commute: ${profile.commute.mode} ${profile.commute.oneWayKm}km. Home: ${profile.home.type}, ${profile.home.windows} windows, Purifier=${profile.home.purifier ? "YES" : "NO"}, budget=${profile.budget}.`;
}

/**
 * Builds a single-retry repair prompt when initial LLM JSON output fails Zod validation.
 */
export function buildCompactRepairPrompt(badOutput: string, validationError: string): string {
  return `Previous JSON failed validation (${validationError}). Fix and return ONLY valid JSON: {"summary":"...","outdoor":"...","indoor":"...","swapNote":"..."} with 1 plain-English sentence per field.
Broken output: ${badOutput.slice(0, 800)}`;
}

/**
 * Builds the system prompt for grounded follow-up Q&A using verified telemetry facts only.
 * Untrusted user questions are always passed strictly in the user message role.
 */
export function buildChatSystemPrompt(
  profile: LifestyleProfile,
  aqi: AqiData,
  planSummary?: string
): string {
  const keyHours = aqi.hourly
    .filter((h) => CHAT_KEY_HOURS.includes(h.hourLabel))
    .map((h) => `${h.hourLabel}: PM2.5 ${h.pm25} ug/m3 (AQI ${h.aqiUS})`)
    .join("; ");

  const safeCity = sanitizePromptInput(aqi.city, 120);
  const safeKidAges = profile.household.kidAges
    ? sanitizePromptInput(profile.household.kidAges, 60)
    : undefined;
  const safePlanSummary = planSummary ? fenceUntrustedInput("plan_summary", planSummary, 160) : undefined;

  return `You are SmogWise, a helpful, calm family air-quality assistant. Answer the parent's question directly in 2-3 clear sentences.
Verified live facts for ${safeCity} (${aqi.timestamp}):
- Current: US AQI ${aqi.aqiUS} (${aqi.category.label}), PM2.5 ${aqi.pm25} ug/m3, trend ${aqi.trend}.
- Cleanest daytime 2-hour window today: ${aqi.bestWindow.startLabel}-${aqi.bestWindow.endLabel} (avg PM2.5 ${aqi.bestWindow.avgPm25} ug/m3). Peak: ${aqi.peakWindow.hourLabel} (PM2.5 ${aqi.peakWindow.pm25} ug/m3).
- Hourly forecast: ${keyHours || `current PM2.5 ${aqi.pm25} ug/m3`}.
- Household: ${profile.household.adults} adult(s), ${profile.household.kids} kid(s)${safeKidAges ? ` (age ${safeKidAges})` : ""}, elderly=${profile.household.elderly ? "yes" : "no"}, asthma=${profile.household.respiratory ? "yes" : "no"}, commute=${profile.commute.mode} (${profile.commute.oneWayKm} km), home=${profile.home.type}/${profile.home.windows}, purifier=${profile.home.purifier ? "yes" : "no"}, budget=${profile.budget}.
Evidence-based guidance:
- DIY box-fan + MERV-13/HEPA filter, wet mopping, and sealing drafty gaps are proven low-budget indoor air hacks.
- Switching from solo car/motorbike to filtered metro cuts tailpipe CO2 and road-corridor PM2.5 exposure.
- When outdoor PM2.5 > 55 ug/m3, keep windows shut and use kitchen exhaust + covered one-pot cooking instead of frying.
- Jaggery/gur, steam cures, and houseplants have no clinical evidence for clearing PM2.5 or replacing HEPA filters.
- Never prescribe medicine or diagnose illness; remind parents to consult a doctor or pediatrician for symptoms.${safePlanSummary ? ` Today's plan: ${safePlanSummary}` : ""}`;
}
