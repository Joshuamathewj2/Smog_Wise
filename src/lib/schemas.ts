/**
 * Strict Zod request and LLM response validation contracts.
 * Unknown properties on inbound API objects are rejected via `.strict()`.
 */

import { z } from "zod";

export const CommuteModeSchema = z.enum([
  "car",
  "bike",
  "bus",
  "metro",
  "walk",
  "cycle",
  "wfh",
]);

export const SwapKindSchema = z.enum([
  "car_to_metro",
  "car_to_bus",
  "car_to_wfh",
  "bike_to_metro",
  "bike_to_bus",
  "bike_to_wfh",
  "shift_outdoor_window",
  "one_pot_cooking",
  "batch_errands",
  "box_fan_hepa_hack",
  "carpool_school_run",
]);

export const LifestyleProfileSchema = z
  .object({
    city: z.string().trim().min(1, "City is required").max(120),
    country: z.string().trim().max(120).optional(),
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    household: z
      .object({
        adults: z.number().int().min(1).max(15),
        kids: z.number().int().min(0).max(15),
        kidAges: z.string().max(60).optional(),
        elderly: z.boolean(),
        respiratory: z.boolean(),
      })
      .strict(),
    commute: z
      .object({
        mode: CommuteModeSchema,
        oneWayKm: z.number().min(0).max(150),
      })
      .strict(),
    home: z
      .object({
        type: z.enum(["apartment", "house"]),
        windows: z.enum(["sealed", "drafty"]),
        purifier: z.boolean(),
      })
      .strict(),
    budget: z.enum(["low", "medium", "high"]),
  })
  .strict();

export const HourlyAqiPointSchema = z
  .object({
    time: z.string(),
    hourLabel: z.string(),
    aqiUS: z.number(),
    pm25: z.number(),
  })
  .strict();

export const AqiDataSchema = z
  .object({
    city: z.string(),
    lat: z.number(),
    lon: z.number(),
    aqiUS: z.number(),
    pm25: z.number(),
    pm10: z.number(),
    no2: z.number(),
    ozone: z.number().optional(),
    category: z
      .object({
        label: z.string(),
        severity: z.enum([
          "good",
          "moderate",
          "sensitive",
          "unhealthy",
          "very-unhealthy",
          "hazardous",
        ]),
        summary: z.string(),
      })
      .strict(),
    timestamp: z.string(),
    localTime: z.string().optional(),
    fetchedAt: z.string(),
    timezone: z.string(),
    source: z.enum(["open-meteo", "waqi", "mock-fallback"]),
    sourceLabel: z.string(),
    isFallback: z.boolean(),
    fallbackReason: z.string().optional(),
    trend: z.enum(["rising", "falling", "steady"]),
    bestWindow: z
      .object({
        startLabel: z.string(),
        endLabel: z.string(),
        avgAqi: z.number(),
        avgPm25: z.number(),
      })
      .strict(),
    peakWindow: z
      .object({
        hourLabel: z.string(),
        aqi: z.number(),
        pm25: z.number(),
      })
      .strict(),
    hourly: z.array(HourlyAqiPointSchema),
  })
  .strict();

/**
 * Strict schema for the LLM's structured plan output.
 * Notice: the LLM NEVER generates impact numbers; it only outputs text + swapKind enums.
 * All numbers are computed server-side by src/lib/impact/.
 */
export const LlmPlanItemSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().min(3).max(120),
  timeWindow: z.string().max(50).optional(),
  action: z.string().min(8).max(400),
  why: z.string().min(8).max(320),
  swapKind: SwapKindSchema.nullable().optional(),
  swapLabel: z.string().max(100).nullable().optional(),
  swapFrom: z.string().max(60).nullable().optional(),
  swapTo: z.string().max(60).nullable().optional(),
});

export const LlmCompactPlanSchema = z.object({
  summary: z.string().trim().min(12).max(260),
  outdoor: z.string().trim().min(12).max(280),
  indoor: z.string().trim().min(12).max(280),
  swapNote: z.string().trim().min(10).max(260),
});

export type LlmCompactPlan = z.infer<typeof LlmCompactPlanSchema>;

export const LlmPlanRawSchema = z.object({
  summary: z.string().min(10).max(360),
  routine: z.array(LlmPlanItemSchema).min(2).max(4),
  indoor: z.array(LlmPlanItemSchema).min(2).max(4),
  swaps: z.array(LlmPlanItemSchema).min(2).max(4),
});

export type LlmPlanRaw = z.infer<typeof LlmPlanRawSchema>;

export const PlanRequestSchema = z
  .object({
    profile: LifestyleProfileSchema,
    aqi: AqiDataSchema.optional(),
    forceFallback: z.boolean().optional(),
  })
  .strict();

export const ChatRequestSchema = z
  .object({
    profile: LifestyleProfileSchema,
    aqi: AqiDataSchema,
    planSummary: z.string().max(1500).optional(),
    history: z
      .array(
        z
          .object({
            role: z.enum(["user", "assistant"]),
            content: z.string().max(2000),
          })
          .strict()
      )
      .max(6)
      .default([]),
    question: z.string().trim().min(2, "Please enter a question").max(500),
  })
  .strict();
