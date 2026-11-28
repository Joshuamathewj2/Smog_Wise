/**
 * JSON extraction, Zod validation, and invented-metric scrubbing for LLM responses.
 */

import { VALID_SWAP_KINDS } from "@/constants/impact";
import { LlmCompactPlanSchema, LlmPlanRawSchema } from "@/lib/schemas";
import type { LlmCompactPlan, LlmPlanRaw, SwapKind } from "@/types";

export type ParseResult<T> = { success: true; data: T } | { success: false; error: string };

/**
 * Extracts a JSON object string from raw LLM output, stripping optional markdown fences.
 */
export function extractJsonString(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

/**
 * Strips any accidental LLM-invented numeric savings (e.g. "by 50%", "₹200", "2 kg CO2")
 * so ONLY the deterministic Impact Engine displays quantified impact numbers.
 */
export function sanitizeNoInventedMetrics(text: string): string {
  return text
    .replace(/\bby\s+\d+(?:\.\d+)?\s*%/gi, "significantly")
    .replace(/(?:₹|rs\.?\s*|\$)\s*\d+(?:[.,]\d+)?/gi, "daily commute spend")
    .replace(/\b\d+(?:\.\d+)?\s*(?:kg|g)\s*(?:of\s*)?co2e?\b/gi, "tailpipe emissions")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function sanitizeRawCandidate(parsed: unknown): unknown {
  if (!parsed || typeof parsed !== "object") return parsed;
  const obj = { ...(parsed as Record<string, unknown>) };

  const cleanList = (arr: unknown, prefix: string) => {
    if (!Array.isArray(arr)) return arr;
    return arr.slice(0, 4).map((entry, idx) => {
      if (!entry || typeof entry !== "object") return entry;
      const item = { ...(entry as Record<string, unknown>) };
      if (!item.id || typeof item.id !== "string") {
        item.id = `${prefix}${idx + 1}`;
      }
      if (item.swapKind !== null && item.swapKind !== undefined) {
        const normalized = String(item.swapKind).trim().toLowerCase() as SwapKind;
        item.swapKind = VALID_SWAP_KINDS.has(normalized) ? normalized : null;
      }
      if (item.timeWindow === null) {
        delete item.timeWindow;
      }
      return item;
    });
  };

  obj.routine = cleanList(obj.routine, "r");
  obj.indoor = cleanList(obj.indoor, "i");
  obj.swaps = cleanList(obj.swaps, "s");
  return obj;
}

function flattenToString(val: unknown): unknown {
  if (typeof val === "string") return val;
  if (Array.isArray(val)) return val.map((v) => String(v)).join(" ");
  if (val && typeof val === "object") {
    return Object.values(val as Record<string, unknown>)
      .map((v) => (typeof v === "string" ? v : String(v)))
      .join(" ");
  }
  return val;
}

/**
 * Parses and validates full 3-section LLM plan JSON against LlmPlanRawSchema.
 */
export function parseAndValidatePlanJson(text: string): ParseResult<LlmPlanRaw> {
  try {
    const parsed: unknown = JSON.parse(extractJsonString(text));
    const result = LlmPlanRawSchema.safeParse(sanitizeRawCandidate(parsed));
    if (result.success) {
      return { success: true, data: result.data };
    }
    return {
      success: false,
      error: result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Invalid JSON syntax",
    };
  }
}

/**
 * Parses and validates compact 4-field LLM JSON output against LlmCompactPlanSchema.
 */
export function parseAndValidateCompactPlanJson(text: string): ParseResult<LlmCompactPlan> {
  try {
    const parsed: unknown = JSON.parse(extractJsonString(text));
    const normalized =
      parsed && typeof parsed === "object"
        ? {
            summary: flattenToString((parsed as Record<string, unknown>).summary),
            outdoor: flattenToString((parsed as Record<string, unknown>).outdoor),
            indoor: flattenToString((parsed as Record<string, unknown>).indoor),
            swapNote: flattenToString((parsed as Record<string, unknown>).swapNote),
          }
        : parsed;
    const result = LlmCompactPlanSchema.safeParse(normalized);
    if (result.success) {
      return { success: true, data: result.data };
    }
    return {
      success: false,
      error: result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Invalid JSON syntax",
    };
  }
}
