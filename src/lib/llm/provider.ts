/**
 * Dependency-inversion LLM provider adapters (Vercel AI SDK + native Ollama) and resolution chain.
 */

import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText, type LanguageModel } from "ai";
import { DEFAULT_LLM_MODELS, LLM_LIMITS } from "@/constants/prompts";
import type { LlmProvider, LlmTextRequest } from "@/types";

interface OllamaChatResponse {
  message?: { content?: string };
}

/**
 * Wraps any Vercel AI SDK LanguageModel behind the SmogWise LlmProvider port.
 */
export function createVercelAiProvider(
  provider: string,
  modelName: string,
  model: LanguageModel
): LlmProvider {
  return {
    provider,
    modelName,
    async generateText(request: LlmTextRequest): Promise<string> {
      const result = await generateText({
        model,
        system: request.system,
        messages: request.messages,
        temperature: request.temperature,
        maxTokens: request.maxTokens,
        abortSignal: AbortSignal.timeout(request.timeoutMs),
      });
      return result.text;
    },
  };
}

/**
 * Wraps a local Ollama HTTP /api/chat endpoint behind the LlmProvider port.
 */
export function createOllamaProvider(
  ollamaHost: string,
  modelName: string,
  fetchFn: typeof fetch = fetch
): LlmProvider {
  return {
    provider: "ollama",
    modelName,
    async generateText(request: LlmTextRequest): Promise<string> {
      const res = await fetchFn(`${ollamaHost}/api/chat`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model: modelName,
          stream: false,
          keep_alive: "30m",
          ...(request.jsonMode ? { format: "json" } : {}),
          options: {
            temperature: request.temperature,
            num_predict: request.maxTokens,
            num_ctx: LLM_LIMITS.ollamaNumCtx,
          },
          messages: [{ role: "system", content: request.system }, ...request.messages],
        }),
        signal: AbortSignal.timeout(request.timeoutMs),
      });
      if (!res.ok) {
        throw new Error(`Ollama HTTP ${res.status}`);
      }
      const data = (await res.json()) as OllamaChatResponse;
      return String(data.message?.content ?? "");
    },
  };
}

/**
 * Resolves ordered LlmProvider implementations from server environment variables.
 */
export function resolveLlmProviders(
  env: Record<string, string | undefined> = process.env
): LlmProvider[] {
  const candidates: LlmProvider[] = [];
  const preferred = (env.LLM_PROVIDER || "").toLowerCase().trim();

  const addOpenAI = () => {
    const key = env.OPENAI_API_KEY?.trim();
    if (!key) return;
    const modelName = env.OPENAI_MODEL?.trim() || DEFAULT_LLM_MODELS.openai;
    const openai = createOpenAI({ apiKey: key });
    candidates.push(createVercelAiProvider("openai", modelName, openai(modelName)));
  };

  const addGemini = () => {
    const key = (env.GEMINI_API_KEY || env.GOOGLE_GENERATIVE_AI_API_KEY)?.trim();
    if (!key) return;
    const modelName = env.GEMINI_MODEL?.trim() || DEFAULT_LLM_MODELS.gemini;
    const google = createGoogleGenerativeAI({ apiKey: key });
    candidates.push(createVercelAiProvider("gemini", modelName, google(modelName)));
  };

  const addAnthropic = () => {
    const key = env.ANTHROPIC_API_KEY?.trim();
    if (!key) return;
    const modelName = env.ANTHROPIC_MODEL?.trim() || DEFAULT_LLM_MODELS.anthropic;
    const anthropic = createAnthropic({ apiKey: key });
    candidates.push(createVercelAiProvider("anthropic", modelName, anthropic(modelName)));
  };

  const addOllama = () => {
    const baseURL = env.OLLAMA_BASE_URL?.trim() || DEFAULT_LLM_MODELS.ollamaBaseUrl;
    const ollamaHost = baseURL.replace(/\/v1\/?$/, "");
    const modelName = env.OLLAMA_MODEL?.trim() || DEFAULT_LLM_MODELS.ollama;
    candidates.push(createOllamaProvider(ollamaHost, modelName));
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
