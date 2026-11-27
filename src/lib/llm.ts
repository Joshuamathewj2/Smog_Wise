import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { generateText, type LanguageModel } from "ai";
import {
  LlmCompactPlanSchema,
  LlmPlanRawSchema,
  type LlmCompactPlan,
  type LlmPlanRaw,
} from "./schemas";
import {
  buildChatSystemPrompt,
  buildCompactPlanSystemPrompt,
  buildCompactPlanUserPrompt,
  buildCompactRepairPrompt,
} from "./prompts";
import type { AqiData, LifestyleProfile } from "./types";

export interface ResolvedModel {
  provider: string;
  modelName: string;
  model: LanguageModel;
  ollamaHost?: string;
}

/**
 * Multi-provider LLM resolver using Vercel AI SDK.
 * Respects explicit LLM_PROVIDER, otherwise auto-selects first configured cloud key
 * and falls back to local Ollama.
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
    const ollamaHost = baseURL.replace(/\/v1\/?$/, "");
    const modelName = process.env.OLLAMA_MODEL?.trim() || "llama3.2:1b";
    const ollama = createOpenAICompatible({
      name: "ollama",
      baseURL,
    });
    candidates.push({ provider: "ollama", modelName, model: ollama(modelName), ollamaHost });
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

  addOpenAI();
  addGemini();
  addOllama();
  addAnthropic();
  return candidates;
}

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

export function parseAndValidateCompactPlanJson(text: string): {
  success: true;
  data: LlmCompactPlan;
} | {
  success: false;
  error: string;
} {
  try {
    const jsonStr = extractJsonString(text);
    const parsed = JSON.parse(jsonStr);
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

async function callOllamaNative(params: {
  host: string;
  model: string;
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
  jsonMode?: boolean;
  maxTokens: number;
  numCtx: number;
  temperature: number;
  timeoutMs: number;
}): Promise<string> {
  const res = await fetch(`${params.host}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: params.model,
      stream: false,
      keep_alive: "30m",
      ...(params.jsonMode ? { format: "json" } : {}),
      options: {
        temperature: params.temperature,
        num_predict: params.maxTokens,
        num_ctx: params.numCtx,
      },
      messages: params.messages,
    }),
    signal: AbortSignal.timeout(params.timeoutMs),
  });
  if (!res.ok) {
    throw new Error(`Ollama HTTP ${res.status}`);
  }
  const data = await res.json();
  return String(data?.message?.content ?? "");
}

async function invokeModelText(params: {
  candidate: ResolvedModel;
  system: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  jsonMode?: boolean;
  maxTokens: number;
  temperature: number;
  timeoutMs: number;
}): Promise<string> {
  const { candidate, system, messages, jsonMode, maxTokens, temperature, timeoutMs } = params;

  if (candidate.provider === "ollama" && candidate.ollamaHost) {
    return callOllamaNative({
      host: candidate.ollamaHost,
      model: candidate.modelName,
      messages: [{ role: "system", content: system }, ...messages],
      jsonMode,
      maxTokens,
      numCtx: 768,
      temperature,
      timeoutMs,
    });
  }

  const result = await generateText({
    model: candidate.model,
    system,
    messages,
    temperature,
    maxTokens,
    abortSignal: AbortSignal.timeout(timeoutMs),
  });
  return result.text;
}

export async function generateCompactPlan(
  profile: LifestyleProfile,
  aqi: AqiData
): Promise<{
  compact: LlmCompactPlan;
  provider: string;
  model: string;
  repairRetried: boolean;
}> {
  const candidates = resolveLlmCandidates();
  if (candidates.length === 0) {
    throw new Error("No LLM provider configured");
  }

  const system = buildCompactPlanSystemPrompt();
  const userPrompt = buildCompactPlanUserPrompt(profile, aqi);
  let lastError = "Unknown LLM error";

  for (const candidate of candidates) {
    try {
      const firstText = await invokeModelText({
        candidate,
        system,
        messages: [{ role: "user", content: userPrompt }],
        jsonMode: true,
        maxTokens: 165,
        temperature: 0.15,
        timeoutMs: 22000,
      });

      const v1 = parseAndValidateCompactPlanJson(firstText);
      if (v1.success) {
        return {
          compact: v1.data,
          provider: candidate.provider,
          model: candidate.modelName,
          repairRetried: false,
        };
      }

      // Automatic single repair retry on schema failure (docs/06 & docs/07)
      const repairText = await invokeModelText({
        candidate,
        system,
        messages: [{ role: "user", content: buildCompactRepairPrompt(firstText, v1.error) }],
        jsonMode: true,
        maxTokens: 200,
        temperature: 0.1,
        timeoutMs: 22000,
      });

      const v2 = parseAndValidateCompactPlanJson(repairText);
      if (v2.success) {
        return {
          compact: v2.data,
          provider: candidate.provider,
          model: candidate.modelName,
          repairRetried: true,
        };
      }

      lastError = `${candidate.provider}/${candidate.modelName} invalid JSON after retry: ${v2.error}`;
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
    ...params.history.slice(-2),
    { role: "user" as const, content: params.question },
  ];

  let lastError = "Unknown LLM error";
  for (const candidate of candidates) {
    try {
      const text = await invokeModelText({
        candidate,
        system,
        messages,
        jsonMode: false,
        maxTokens: 150,
        temperature: 0.2,
        timeoutMs: 18000,
      });

      if (text.trim().length > 10) {
        return {
          text: text.trim(),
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
