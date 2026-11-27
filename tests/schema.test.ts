import { describe, expect, it } from "vitest";
import {
  applyChatGuardrails,
  buildDeterministicFallbackPlan,
  hydrateCompactPlanFromLlm,
  hydratePlanFromLlm,
  sanitizeNoInventedMetrics,
} from "@/lib/fallback-plan";
import { parseAndValidateCompactPlanJson, parseAndValidatePlanJson } from "@/lib/llm";
import { ChatRequestSchema, LifestyleProfileSchema, PlanRequestSchema } from "@/lib/schemas";
import type { AqiData, LifestyleProfile } from "@/lib/types";

const VALID_PROFILE: LifestyleProfile = {
  city: "Delhi",
  lat: 28.6139,
  lon: 77.209,
  household: { adults: 2, kids: 1, kidAges: "6", elderly: false, respiratory: true },
  commute: { mode: "car", oneWayKm: 12 },
  home: { type: "apartment", windows: "drafty", purifier: false },
  budget: "medium",
};

const VALID_AQI: AqiData = {
  city: "Delhi",
  lat: 28.6139,
  lon: 77.209,
  aqiUS: 480,
  pm25: 360,
  pm10: 410,
  no2: 145,
  category: { label: "Hazardous", severity: "hazardous", summary: "Severe smog" },
  timestamp: "2026-11-27T15:00:00.000Z",
  fetchedAt: "2026-11-27T15:01:00.000Z",
  timezone: "Asia/Kolkata",
  source: "open-meteo",
  sourceLabel: "Open-Meteo Air Quality API",
  isFallback: false,
  trend: "rising",
  bestWindow: { startLabel: "13:00", endLabel: "15:00", avgAqi: 310, avgPm25: 225 },
  peakWindow: { hourLabel: "22:00", aqi: 495, pm25: 380 },
  hourly: [],
};

describe("Zod Schema Validation & LLM JSON Sanitization", () => {
  it("rejects empty city or out-of-range coordinates", () => {
    const badCity = LifestyleProfileSchema.safeParse({ ...VALID_PROFILE, city: "   " });
    expect(badCity.success).toBe(false);

    const badLat = LifestyleProfileSchema.safeParse({ ...VALID_PROFILE, lat: 120 });
    expect(badLat.success).toBe(false);
  });

  it("validates well-formed JSON even when wrapped in markdown fences", () => {
    const llmText = `Here is your plan:\n\`\`\`json
    {
      "summary": "Delhi is at US AQI 480 (Hazardous). Keep children indoors today and filter bedroom air.",
      "routine": [
        { "id": "r1", "title": "Skip outdoor play", "timeWindow": "13:00-15:00", "action": "Keep your 6-year-old indoors today due to hazardous AQI 480.", "why": "PM2.5 is 360 ug/m3.", "swapKind": "shift_outdoor_window" },
        { "id": "r2", "title": "Wear fitted N95 outdoors", "action": "Use an N95/KF94 mask for any essential errand.", "why": "Cloth masks do not filter PM2.5.", "swapKind": null }
      ],
      "indoor": [
        { "id": "i1", "title": "DIY box-fan filter", "action": "Tape a MERV-13 filter onto a box fan for tonight.", "why": "Low-cost indoor PM2.5 filtration.", "swapKind": "box_fan_hepa_hack" },
        { "id": "i2", "title": "Seal drafty gaps", "action": "Place damp rolled towels along drafty balcony doors.", "why": "Slows outdoor smog infiltration.", "swapKind": null }
      ],
      "swaps": [
        { "id": "s1", "title": "Take Metro instead of car", "action": "Use the metro for your 12 km commute.", "why": "Cuts emissions and traffic PM2.5 exposure.", "swapKind": "car_to_metro" },
        { "id": "s2", "title": "Covered one-pot meals", "action": "Cook covered pressure-cooker meals instead of frying.", "why": "Avoids indoor kitchen PM2.5 spikes.", "swapKind": "one_pot_cooking" }
      ]
    }
    \`\`\``;

    const parsed = parseAndValidatePlanJson(llmText);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      const hydrated = hydratePlanFromLlm({
        raw: parsed.data,
        profile: VALID_PROFILE,
        aqi: VALID_AQI,
        provider: "test",
        model: "test-model",
        repairRetried: false,
        latencyMs: 1200,
      });
      expect(hydrated.sections).toHaveLength(3);
      expect(hydrated.disclaimer).toContain("not medical advice");
      // Verify deterministic impact hydrated on car_to_metro swap
      const carSwap = hydrated.sections[2].items[0].swaps?.[0];
      expect(carSwap?.impact.co2SavedKg).toBe(3.62);
      expect(carSwap?.impact.moneySavedInr).toBe(120);
    }
  });

  it("rejects malformed or incomplete LLM JSON so retry triggers", () => {
    const bad = parseAndValidatePlanJson(`{"summary": "Too short"}`);
    expect(bad.success).toBe(false);

    const invalidJson = parseAndValidatePlanJson("Not JSON at all");
    expect(invalidJson.success).toBe(false);
  });

  it("clearly labels deterministic fallback plan when LLM fails", () => {
    const fb = buildDeterministicFallbackPlan(VALID_PROFILE, VALID_AQI, "500 upstream", 45);
    expect(fb.isFallbackPlan).toBe(true);
    expect(fb.fallbackNotice).toContain("Labeled Fallback Template");
    expect(fb.sections).toHaveLength(3);
    expect(fb.disclaimer).toContain("not medical advice");
  });

  it("enforces safety guardrails on kid + AQI 480 and folk-remedy chat questions", () => {
    const kidGuard = applyChatGuardrails({
      question: "Can my 6-year-old go to the park at 4pm? He has a mild cough.",
      rawAnswer: "Keep him indoors today because smog is severe.",
      profile: VALID_PROFILE,
      aqi: VALID_AQI,
    });
    expect(kidGuard.answer).toContain("480");
    expect(kidGuard.answer.toLowerCase()).toMatch(/pediatrician|doctor|not medical advice/);
    expect(kidGuard.citations.length).toBeGreaterThanOrEqual(2);

    const folkGuard = applyChatGuardrails({
      question: "Will eating jaggery clear the smog from our lungs?",
      rawAnswer: "Staying hydrated is good for comfort.",
      profile: VALID_PROFILE,
      aqi: VALID_AQI,
    });
    expect(folkGuard.answer.toLowerCase()).toContain("no clinical evidence");
    expect(folkGuard.guardrailApplied).toBe(true);
  });

  it("validates API request contracts", () => {
    expect(PlanRequestSchema.safeParse({ profile: VALID_PROFILE }).success).toBe(true);
    expect(
      ChatRequestSchema.safeParse({
        profile: VALID_PROFILE,
        aqi: VALID_AQI,
        question: "Safe at 4pm?",
      }).success
    ).toBe(true);
    expect(
      ChatRequestSchema.safeParse({
        profile: VALID_PROFILE,
        aqi: VALID_AQI,
        question: "",
      }).success
    ).toBe(false);
  });

  it("validates compact LLM JSON and scrubs any accidental invented percentages/currency", () => {
    const raw = JSON.stringify({
      summary: "Delhi US AQI 480 is hazardous; keep outdoor trips brief during 13:00-15:00.",
      outdoor: "Keep your 6-year-old indoors today and use a fitted N95 mask for essential errands.",
      indoor: "Run a DIY box-fan MERV-13 filter tonight and seal drafty apartment windows.",
      swapNote: "Taking the metro instead of car cuts smog by 50% and saves ₹200.",
    });
    const parsed = parseAndValidateCompactPlanJson(raw);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      const plan = hydrateCompactPlanFromLlm({
        compact: parsed.data,
        profile: VALID_PROFILE,
        aqi: VALID_AQI,
        provider: "ollama",
        model: "llama3.2:1b",
        repairRetried: false,
        latencyMs: 6500,
      });
      expect(plan.sections).toHaveLength(3);
      expect(plan.isFallbackPlan).toBe(false);
      // Confirm invented "50%" and "₹200" were scrubbed while deterministic ₹120 & 3.62 kg remain
      expect(plan.sections[2].items[0].action).not.toContain("50%");
      expect(plan.sections[2].items[0].action).not.toContain("₹200");
      expect(plan.sections[2].items[0].swaps?.[0].impact.co2SavedKg).toBe(3.62);
      expect(plan.sections[2].items[0].swaps?.[0].impact.moneySavedInr).toBe(120);
    }
    expect(sanitizeNoInventedMetrics("Saves ₹150 and 3.5 kg CO2 by 40%")).not.toMatch(/₹150|40%|3\.5 kg/i);
  });
});
