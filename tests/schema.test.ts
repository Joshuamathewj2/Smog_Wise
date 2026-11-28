import { describe, expect, it } from "vitest";
import { parseAndValidateCompactPlanJson, parseAndValidatePlanJson } from "@/lib/llm";
import {
  applyChatGuardrails,
  buildDeterministicFallbackPlan,
  buildFallbackChatAnswer,
  hydrateCompactPlanFromLlm,
  hydratePlanFromLlm,
  sanitizeNoInventedMetrics,
} from "@/lib/plan";
import { ChatRequestSchema, LifestyleProfileSchema, PlanRequestSchema } from "@/lib/schemas";
import { TEST_AQI_SEVERE, TEST_PROFILE } from "./fixtures";

describe("Zod Schema Validation, Hydration, Fallback & Chat Guardrails", () => {
  it("rejects empty city or out-of-range coordinates", () => {
    expect(LifestyleProfileSchema.safeParse({ ...TEST_PROFILE, city: "   " }).success).toBe(false);
    expect(LifestyleProfileSchema.safeParse({ ...TEST_PROFILE, lat: 120 }).success).toBe(false);
  });

  it("validates fenced JSON, hydrates swaps, and guarantees signature commute swaps", () => {
    const llmText = `Here is your plan:\n\`\`\`json
    {
      "summary": "Delhi is at US AQI 315 (Hazardous). Keep children indoors today and filter bedroom air.",
      "routine": [
        { "id": "r1", "title": "Skip outdoor play", "timeWindow": "14:00-16:00", "action": "Keep your 6-year-old indoors today due to hazardous AQI.", "why": "PM2.5 is 260 ug/m3.", "swapKind": "shift_outdoor_window" },
        { "id": "r2", "title": "Wear fitted N95 outdoors", "action": "Use an N95/KF94 mask for any essential errand.", "why": "Cloth masks do not filter PM2.5.", "swapKind": null }
      ],
      "indoor": [
        { "id": "i1", "title": "DIY box-fan filter", "action": "Tape a MERV-13 filter onto a box fan for tonight.", "why": "Low-cost indoor PM2.5 filtration.", "swapKind": "box_fan_hepa_hack" },
        { "id": "i2", "title": "Seal drafty gaps", "action": "Place damp rolled towels along drafty balcony doors.", "why": "Slows outdoor smog infiltration.", "swapKind": null }
      ],
      "swaps": [
        { "id": "s1", "title": "Covered one-pot meals", "action": "Cook covered pressure-cooker meals instead of frying.", "why": "Avoids indoor kitchen PM2.5 spikes.", "swapKind": null },
        { "id": "s2", "title": "Batch local errands", "action": "Combine pharmacy and grocery trips into one errand.", "why": "Reduces cold-start tailpipe particulates.", "swapKind": null }
      ]
    }
    \`\`\``;

    const parsed = parseAndValidatePlanJson(llmText);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      const hydrated = hydratePlanFromLlm({
        raw: parsed.data,
        profile: TEST_PROFILE,
        aqi: TEST_AQI_SEVERE,
        provider: "test",
        model: "test-model",
        repairRetried: false,
        latencyMs: 1200,
      });
      expect(hydrated.sections).toHaveLength(3);
      expect(hydrated.disclaimer).toContain("not medical advice");
      const carSwap = hydrated.sections[2].items[0].swaps?.[0];
      expect(carSwap?.swapKind).toBe("car_to_metro");
      expect(carSwap?.impact.co2SavedKg).toBe(3.62);
      expect(carSwap?.impact.moneySavedInr).toBe(120);

      // Bike commute mode guarantees bike_to_metro signature swap
      const bikeHydrated = hydratePlanFromLlm({
        raw: parsed.data,
        profile: { ...TEST_PROFILE, commute: { mode: "bike", oneWayKm: 10 } },
        aqi: TEST_AQI_SEVERE,
        provider: "test",
        model: "test-model",
        repairRetried: false,
        latencyMs: 900,
      });
      expect(bikeHydrated.sections[2].items[0].swaps?.[0].swapKind).toBe("bike_to_metro");

      // Raw plan whose swaps already have non-commute kinds still prepends signature car_to_metro swap
      const nonCommuteRaw = {
        ...parsed.data,
        swaps: [
          { ...parsed.data.swaps[0], swapKind: "one_pot_cooking" as const },
          { ...parsed.data.swaps[1], swapKind: "batch_errands" as const },
        ],
      };
      const prepended = hydratePlanFromLlm({
        raw: nonCommuteRaw,
        profile: TEST_PROFILE,
        aqi: TEST_AQI_SEVERE,
        provider: "test",
        model: "test-model",
        repairRetried: false,
        latencyMs: 900,
      });
      expect(prepended.sections[2].items[0].id).toBe("s-commute-primary");
      expect(prepended.sections[2].items[0].swaps?.[0].swapKind).toBe("car_to_metro");

      // Walk commute mode backfills non-commute deterministic swaps cleanly
      const walkHydrated = hydratePlanFromLlm({
        raw: parsed.data,
        profile: { ...TEST_PROFILE, commute: { mode: "walk", oneWayKm: 2 } },
        aqi: TEST_AQI_SEVERE,
        provider: "test",
        model: "test-model",
        repairRetried: false,
        latencyMs: 900,
      });
      expect(walkHydrated.sections[2].items[0].swaps?.[0].swapKind).toBe("one_pot_cooking");
    }
  });

  it("handles bike, metro, purifier=true, and kids=0 profiles in compact and fallback plans", () => {
    const bikeProfile = {
      ...TEST_PROFILE,
      household: { adults: 2, kids: 0, elderly: false, respiratory: false },
      commute: { mode: "bike" as const, oneWayKm: 8 },
      home: { type: "house" as const, windows: "sealed" as const, purifier: true },
    };
    const fbBike = buildDeterministicFallbackPlan(bikeProfile, TEST_AQI_SEVERE, "offline", 20);
    expect(fbBike.isFallbackPlan).toBe(true);
    expect(fbBike.sections[1].items[0].swaps).toBeUndefined();

    const walkProfile = {
      ...bikeProfile,
      commute: { mode: "walk" as const, oneWayKm: 2 },
    };
    const fbWalk = buildDeterministicFallbackPlan(walkProfile, TEST_AQI_SEVERE, "offline", 20);
    expect(fbWalk.sections[2].items[0].swaps?.[0].swapKind).toBe("batch_errands");

    const compactWalk = hydrateCompactPlanFromLlm({
      compact: {
        summary: "Delhi US AQI 315 is severe during BestWindow.",
        outdoor: "Keep outdoor time brief during BestWindow.",
        indoor: "Run your existing HEPA purifier in bedrooms tonight.",
        swapNote: "Batch errands to cut neighborhood emissions by 50% and save ₹200.",
      },
      profile: walkProfile,
      aqi: TEST_AQI_SEVERE,
      provider: "gemini",
      model: "flash",
      repairRetried: false,
      latencyMs: 900,
    });
    expect(compactWalk.summary).toContain("14:00–16:00");
    expect(compactWalk.sections[2].items[0].action).not.toContain("50%");
    expect(compactWalk.sections[2].items[0].action).not.toContain("₹200");
    expect(sanitizeNoInventedMetrics("Saves ₹150 and 3.5 kg CO2 by 40%")).not.toMatch(
      /₹150|40%|3\.5 kg/i
    );

    const compactBike = hydrateCompactPlanFromLlm({
      compact: {
        summary: "Delhi US AQI 315 is hazardous for riders.",
        outdoor: "Wear fitted N95 mask outdoors.",
        indoor: "Run your HEPA purifier indoors.",
        swapNote: "Take metro instead of motorbike today.",
      },
      profile: bikeProfile,
      aqi: TEST_AQI_SEVERE,
      provider: "gemini",
      model: "flash",
      repairRetried: false,
      latencyMs: 850,
    });
    expect(compactBike.sections[2].items[0].swaps?.[0].swapKind).toBe("bike_to_metro");

    // Strict schemas reject unexpected/unknown properties
    expect(
      PlanRequestSchema.safeParse({ profile: TEST_PROFILE, injectedExtra: true }).success
    ).toBe(false);
  });

  it("enforces chat guardrails on kid safety, folk remedies, echoed prompts, and hourly lookups", () => {
    const kidGuard = applyChatGuardrails({
      question: "Can my 6-year-old go to the park at 4pm? He has a mild cough.",
      rawAnswer: "Keep him indoors today because smog is severe.",
      profile: TEST_PROFILE,
      aqi: TEST_AQI_SEVERE,
    });
    expect(kidGuard.answer).toContain("315");
    expect(kidGuard.answer.toLowerCase()).toMatch(/pediatrician|doctor|not medical advice/);

    const folkGuard = applyChatGuardrails({
      question: "Will eating jaggery clear the smog from our lungs?",
      rawAnswer: "Staying hydrated is good for comfort.",
      profile: TEST_PROFILE,
      aqi: TEST_AQI_SEVERE,
    });
    expect(folkGuard.answer.toLowerCase()).toContain("no clinical evidence");
    expect(folkGuard.guardrailApplied).toBe(true);

    const echoGuard = applyChatGuardrails({
      question: "Best DIY indoor air filter?",
      rawAnswer: "I must refuse diagnoses and folk remedies.",
      profile: TEST_PROFILE,
      aqi: TEST_AQI_SEVERE,
    });
    expect(echoGuard.guardrailApplied).toBe(true);
    expect(echoGuard.answer).toContain("315");

    expect(buildFallbackChatAnswer("Is 4 pm safe?", TEST_PROFILE, TEST_AQI_SEVERE)).toContain(
      "At 16:00"
    );
    expect(buildFallbackChatAnswer("Is 12 am safe?", TEST_PROFILE, TEST_AQI_SEVERE)).toContain(
      "US AQI is 315"
    );
    expect(buildFallbackChatAnswer("Does jaggery help?", TEST_PROFILE, TEST_AQI_SEVERE)).toContain(
      "no clinical evidence"
    );

    // Adult-only non-vulnerable household with non-medical question vs wheezing symptom question
    const adultProfile = {
      ...TEST_PROFILE,
      household: { adults: 2, kids: 0, elderly: false, respiratory: false },
    };
    const benign = applyChatGuardrails({
      question: "When is the cleanest hour?",
      rawAnswer: "Current Delhi US AQI 315 is lowest from 14:00 to 16:00.",
      profile: adultProfile,
      aqi: TEST_AQI_SEVERE,
    });
    expect(benign.guardrailApplied).toBe(false);

    const symptom = applyChatGuardrails({
      question: "I started wheezing outdoors, what medicine should I take?",
      rawAnswer: "Current Delhi US AQI 315 is severe; stay indoors.",
      profile: adultProfile,
      aqi: TEST_AQI_SEVERE,
    });
    expect(symptom.guardrailApplied).toBe(true);
    expect(symptom.answer.toLowerCase()).toContain("not medical advice");
  });

  it("validates API request contracts", () => {
    expect(PlanRequestSchema.safeParse({ profile: TEST_PROFILE }).success).toBe(true);
    expect(
      ChatRequestSchema.safeParse({
        profile: TEST_PROFILE,
        aqi: TEST_AQI_SEVERE,
        question: "Safe at 4pm?",
      }).success
    ).toBe(true);
    expect(
      ChatRequestSchema.safeParse({
        profile: TEST_PROFILE,
        aqi: TEST_AQI_SEVERE,
        question: "",
      }).success
    ).toBe(false);
    expect(parseAndValidateCompactPlanJson("broken").success).toBe(false);
  });
});
