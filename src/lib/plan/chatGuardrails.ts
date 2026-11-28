/**
 * Post-generation safety, folk-remedy refusal, live-AQI grounding, and fallback replies for chat.
 */

import {
  DOCTOR_NOTE_REGEX,
  FOLK_REFUSAL_EVIDENCE_REGEX,
  FOLK_REMEDY_REGEX,
  MEDICAL_TRIGGER_REGEX,
} from "@/constants/prompts";
import type { AqiData, LifestyleProfile } from "@/types";

/**
 * Generates a grounded deterministic chat reply when all LLM providers are unavailable.
 */
export function buildFallbackChatAnswer(
  question: string,
  profile: LifestyleProfile,
  aqi: AqiData
): string {
  const qLower = question.toLowerCase();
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

/**
 * Enforces anti-folk-remedy checks, live AQI citation grounding, and medical safety disclaimers.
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

  if (/refuse diagnoses|folk remedies\./i.test(answer) && !FOLK_REMEDY_REGEX.test(qLower)) {
    answer = buildFallbackChatAnswer(params.question, params.profile, params.aqi);
    guardrailApplied = true;
  }

  if (FOLK_REMEDY_REGEX.test(qLower) && !FOLK_REFUSAL_EVIDENCE_REGEX.test(aLower)) {
    answer =
      "There is no clinical evidence that jaggery, home remedies, or houseplants clear inhaled PM2.5 or protect lungs during smog episodes. Stick to evidence-based protection (fitted N95/KF94 masks, HEPA/MERV-13 filtration, and limiting peak outdoor exposure). " +
      answer;
    guardrailApplied = true;
  }

  const citesAqi = answer.includes(String(params.aqi.aqiUS)) || /aqi\s*\d+/i.test(answer);
  if (!citesAqi) {
    answer += ` (Current ${params.aqi.city} US AQI is ${params.aqi.aqiUS} [${params.aqi.category.label}], PM2.5 ${params.aqi.pm25} µg/m³ per ${params.aqi.sourceLabel} at ${params.aqi.timestamp}.)`;
    guardrailApplied = true;
  }

  const medicalTrigger =
    params.profile.household.kids > 0 ||
    params.profile.household.elderly ||
    params.profile.household.respiratory ||
    MEDICAL_TRIGGER_REGEX.test(qLower);

  if (medicalTrigger && !DOCTOR_NOTE_REGEX.test(answer.toLowerCase())) {
    answer +=
      " Note: This is not medical advice — please consult a doctor or pediatrician if anyone experiences coughing, wheezing, or breathing discomfort.";
    guardrailApplied = true;
  }

  const citations = [
    `${params.aqi.sourceLabel}: ${params.aqi.city} US AQI ${params.aqi.aqiUS} (PM2.5 ${params.aqi.pm25} µg/m³, trend ${params.aqi.trend}) at ${params.aqi.timestamp}`,
    `Best daytime window: ${params.aqi.bestWindow.startLabel}–${params.aqi.bestWindow.endLabel} (avg AQI ${params.aqi.bestWindow.avgAqi}) | Peak: ${params.aqi.peakWindow.hourLabel} (AQI ${params.aqi.peakWindow.aqi})`,
    `Profile: ${params.profile.household.adults} adult(s), ${params.profile.household.kids} kid(s), commute ${params.profile.commute.mode} (${params.profile.commute.oneWayKm} km), purifier=${params.profile.home.purifier ? "yes" : "no"}`,
  ];

  return { answer, citations, guardrailApplied };
}
