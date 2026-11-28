/**
 * Dependency-inversion contracts for swappable LLM text generation providers.
 */

import type { ChatHistoryEntry } from "./chat";
import type { LlmCompactPlan } from "./plan";

export interface LlmTextRequest {
  system: string;
  messages: ChatHistoryEntry[];
  jsonMode?: boolean;
  maxTokens: number;
  temperature: number;
  timeoutMs: number;
}

/**
 * Port implemented by every LLM backend (Gemini, OpenAI, Anthropic, Ollama, or test mock).
 */
export interface LlmProvider {
  readonly provider: string;
  readonly modelName: string;
  generateText(request: LlmTextRequest): Promise<string>;
}

export interface CompactPlanGenerationResult {
  compact: LlmCompactPlan;
  provider: string;
  model: string;
  repairRetried: boolean;
}

export interface ChatReplyGenerationResult {
  text: string;
  provider: string;
  model: string;
}
