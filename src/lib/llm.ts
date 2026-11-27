import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { generateText, type LanguageModel } from "ai";
import { LlmPlanRawSchema, type LlmPlanRaw } from "./schemas";
import { buildPlanSystemPrompt, buildPlanUserPrompt, buildRepairPrompt, buildChatSystemPrompt } from "./prompts";
import type { AqiData, LifestyleProfile } from "./types";

export interface ResolvedModel {
  provider: string;
  modelName: string;
  model: LanguageModel;
}

/**
 * Multi-provider LLM resolver using Vercel AI SDK.
 * Respects explicit LLM_PROVIDER, otherwise auto-selects first configured cloud key
 * and falls back to local Ollama (OpenAI-compatible endpoint).
 */
export function resolveLlmCandidates(): ResolvedModel[] {
  const candidates: ResolvedModel[] = [];
  const preferred = (process.env.LLM_PROVIDER || "").toLowerCase().trim();

  const addOpenAI = () => {
    const key = process.env.OPENAI_API_KEY?.trim();
    if (!key) return;
    const modelName = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
    const openai = createOpenAI({ apiKey: key });
    candidates.push({ provider: "openai", modelName, model: openai(modelName) });
  };

  const addGemini = () => {
    const key = (process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY)?.trim();
    if (!key) return;
    const modelName = process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
    const google = createGoogleGenerativeAI({ apiKey: key });
    candidates.push({ provider: "gemini", modelName, model: google(modelName) });
  };

  const addAnthropic = () => {
    const key = process.env.ANTHROPIC_API_KEY?.trim();
    if (!key) return;
    const modelName = process.env.ANTHROPIC_MODEL?.trim() || "claude-3-5-haiku-latest";
    const anthropic = createAnthropic({ apiKey: key });
    candidates.push({ provider: "anthropic", modelName, model: anthropic(modelName) });
  };

  const addOllama = () => {
    const baseURL = process.env.OLLAMA_BASE_URL?.trim() || "http://127.0.0.1:11434/v1";
    const modelName = process.env.OLLAMA_MODEL?.trim() || "llama3.2:1b";
    const ollama = createOpenAICompatible({
      name: "ollama",
      baseURL,
    });
    candidates.push({ provider: "ollama", modelName, model: ollama(modelName) });
  };

  if (preferred === "ollama") {
    addOllama();
    addOpenAI();
    addGemini();
    return candidates;
  }
  if (preferred === "openai") {
    addOpenAI();
    addGemini();
    addOllama();
    return candidates;
  }
  if (preferred === "gemini") {
    addGemini();
    addOpenAI();
    addOllama();
    return candidates;
  }
  if (preferred === "anthropic") {
    addAnthropic();
    addOpenAI();
    addGemini();
    addOllama();
    return candidates;
  }

  // Default priority: OpenAI -> Gemini -> Ollama -> Anthropic
  addOpenAI();
  addGemini();
  addOllama();
  addAnthropic();
  return candidates;
}

/**
 * Extracts a JSON object cleanly from LLM output (tolerates markdown fences or leading text).
 */
export function extractJsonString(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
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
 * Normalizes minor structural quirks from smaller local LLMs before strict Zod validation
 * (e.g., invalid swapKind string coerced to null rather than crashing, ensuring item IDs exist).
 * Does NOT fabricate missing sections — strict Zod still rejects incomplete plans and triggers retry.
 */
const VALID_SWAP_KINDS = new Set([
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
        const normalized = String(item.swapKind).trim().toLowerCase();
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

export function parseAndValidatePlanJson(text: string): {
  success: true;
  data: LlmPlanRaw;
} | {
  success: false;
  error: string;
} {
  try {
    const jsonStr = extractJsonString(text);
    const parsed = JSON.parse(jsonStr);
    const sanitized = sanitizeRawCandidate(parsed);
    const result = LlmPlanRawSchema.safeParse(sanitized);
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

export async function generateStructuredPlan(
  profile: LifestyleProfile,
  aqi: AqiData
): Promise<{
  raw: LlmPlanRaw;
  provider: string;
  model: string;
  repairRetried: boolean;
}> {
  const candidates = resolveLlmCandidates();
  if (candidates.length === 0) {
    throw new Error("No LLM provider configured");
  }

  const systemPrompt = buildPlanSystemPrompt();
  const userPrompt = buildPlanUserPrompt(profile, aqi);
  let lastError = "Unknown LLM error";

  for (const candidate of candidates) {
    try {
      const firstPass = await generateText({
        model: candidate.model,
        system: systemPrompt,
        prompt: userPrompt,
        temperature: 0.2,
        maxTokens: 900,
        abortSignal: AbortSignal.timeout(25000),
      });

      const v1 = parseAndValidatePlanJson(firstPass.text);
      if (v1.success) {
        return {
          raw: v1.data,
          provider: candidate.provider,
          model: candidate.modelName,
          repairRetried: false,
        };
      }

      // Auto-retry once with explicit schema repair prompt (docs/06 & docs/07)
      const repairPass = await generateText({
        model: candidate.model,
        system: systemPrompt,
        prompt: buildRepairPrompt(firstPass.text, v1.error),
        temperature: 0.1,
        maxTokens: 900,
        abortSignal: AbortSignal.timeout(25000),
      });

      const v2 = parseAndValidatePlanJson(repairPass.text);
      if (v2.success) {
        return {
          raw: v2.data,
          provider: candidate.provider,
          model: candidate.modelName,
          repairRetried: true,
        };
      }

      lastError = `${candidate.provider}/${candidate.modelName} JSON invalid after retry: ${v2.error}`;
    } catch (err) {
      lastError = `${candidate.provider}/${candidate.modelName}: ${
        err instanceof Error ? err.message : String(err)
      }`;
    }
  }

  throw new Error(lastError);
}

export async function generateGroundedChatReply(params: {
  profile: LifestyleProfile;
  aqi: AqiData;
  planSummary?: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  question: string;
}): Promise<{ text: string; provider: string; model: string }> {
  const candidates = resolveLlmCandidates();
  if (candidates.length === 0) {
    throw new Error("No LLM provider configured");
  }

  const system = buildChatSystemPrompt(params.profile, params.aqi, params.planSummary);
  const messages = [
    ...params.history.slice(-4),
    { role: "user" as const, content: params.question },
  ];

  let lastError = "Unknown LLM error";
  for (const candidate of candidates) {
    try {
      const result = await generateText({
        model: candidate.model,
        system,
        messages,
        temperature: 0.25,
        maxTokens: 280,
        abortSignal: AbortSignal.timeout(20000),
      });
      if (result.text.trim().length > 10) {
        return {
          text: result.text.trim(),
          provider: candidate.provider,
          model: candidate.modelName,
        };
      }
      lastError = `${candidate.provider}/${candidate.modelName} returned empty text`;
    } catch (err) {
      lastError = `${candidate.provider}/${candidate.modelName}: ${
        err instanceof Error ? err.message : String(err)
      }`;
    }
  }

  throw new Error(lastError);
}
