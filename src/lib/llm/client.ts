/**
 * High-level LLM orchestration client with automatic JSON repair retry and provider failover.
 * Depends strictly on the injected LlmProvider port (Dependency Inversion Principle).
 */

import { LLM_LIMITS } from "@/constants/prompts";
import { fenceUntrustedInput, redactSecrets } from "@/lib/security/sanitize";
import type {
  AqiData,
  ChatHistoryEntry,
  ChatReplyGenerationResult,
  CompactPlanGenerationResult,
  LifestyleProfile,
  LlmProvider,
} from "@/types";
import { parseAndValidateCompactPlanJson } from "./parser";
import {
  buildChatSystemPrompt,
  buildCompactPlanSystemPrompt,
  buildCompactPlanUserPrompt,
  buildCompactRepairPrompt,
} from "./prompts";
import { resolveLlmProviders } from "./provider";

/**
 * Generates a compact, Zod-validated 4-field smog plan with a single automatic repair retry.
 */
export async function generateCompactPlan(
  profile: LifestyleProfile,
  aqi: AqiData,
  providers: LlmProvider[] = resolveLlmProviders()
): Promise<CompactPlanGenerationResult> {
  if (providers.length === 0) {
    throw new Error("No LLM provider configured");
  }

  const system = buildCompactPlanSystemPrompt();
  const userPrompt = buildCompactPlanUserPrompt(profile, aqi);
  let lastError = "Unknown LLM error";

  for (const candidate of providers) {
    try {
      const firstText = await candidate.generateText({
        system,
        messages: [{ role: "user", content: userPrompt }],
        jsonMode: true,
        maxTokens: LLM_LIMITS.planMaxTokens,
        temperature: LLM_LIMITS.planTemperature,
        timeoutMs: LLM_LIMITS.planTimeoutMs,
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

      const repairText = await candidate.generateText({
        system,
        messages: [{ role: "user", content: buildCompactRepairPrompt(firstText, v1.error) }],
        jsonMode: true,
        maxTokens: LLM_LIMITS.repairMaxTokens,
        temperature: LLM_LIMITS.repairTemperature,
        timeoutMs: LLM_LIMITS.planTimeoutMs,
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
      const rawMsg = err instanceof Error ? err.message : String(err);
      lastError = `${candidate.provider}/${candidate.modelName}: ${redactSecrets(rawMsg)}`;
    }
  }

  throw new Error(lastError);
}

/**
 * Generates a grounded conversational reply for follow-up questions about today's smog plan.
 */
export async function generateGroundedChatReply(
  params: {
    profile: LifestyleProfile;
    aqi: AqiData;
    planSummary?: string;
    history: ChatHistoryEntry[];
    question: string;
  },
  providers: LlmProvider[] = resolveLlmProviders()
): Promise<ChatReplyGenerationResult> {
  if (providers.length === 0) {
    throw new Error("No LLM provider configured");
  }

  const system = buildChatSystemPrompt(params.profile, params.aqi, params.planSummary);
  const messages: ChatHistoryEntry[] = [
    ...params.history.slice(-LLM_LIMITS.maxHistoryTurns),
    { role: "user", content: fenceUntrustedInput("question", params.question, 500) },
  ];

  let lastError = "Unknown LLM error";
  for (const candidate of providers) {
    try {
      const text = await candidate.generateText({
        system,
        messages,
        jsonMode: false,
        maxTokens: LLM_LIMITS.chatMaxTokens,
        temperature: LLM_LIMITS.chatTemperature,
        timeoutMs: LLM_LIMITS.chatTimeoutMs,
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
      const rawMsg = err instanceof Error ? err.message : String(err);
      lastError = `${candidate.provider}/${candidate.modelName}: ${redactSecrets(rawMsg)}`;
    }
  }

  throw new Error(lastError);
}
