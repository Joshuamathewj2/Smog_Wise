/**
 * POST /api/chat — Grounded follow-up Q&A with rate limits, sanitization, and medical guardrails.
 */

import { NextResponse } from "next/server";
import { MEDICAL_DISCLAIMER } from "@/constants/prompts";
import { API_MAX_BODY_BYTES, API_RATE_LIMITS } from "@/constants/security";
import { generateGroundedChatReply } from "@/lib/llm";
import { applyChatGuardrails, buildFallbackChatAnswer } from "@/lib/plan";
import { ChatRequestSchema } from "@/lib/schemas";
import {
  sanitizeChatHistory,
  sanitizeProfile,
  sanitizePromptInput,
  withApiGuards,
} from "@/lib/security";
import type { ChatResponsePayload } from "@/types";

export const POST = withApiGuards(
  {
    allowedMethods: ["POST"],
    rateLimit: API_RATE_LIMITS.chat,
    maxBodyBytes: API_MAX_BODY_BYTES,
    bodySchema: ChatRequestSchema,
    invalidBodyMessage: "Invalid chat request payload.",
  },
  async ({ body }) => {
    const profile = sanitizeProfile(body.profile);
    const question = sanitizePromptInput(body.question, 500);
    const planSummary = body.planSummary
      ? sanitizePromptInput(body.planSummary, 1000)
      : undefined;
    const history = sanitizeChatHistory(body.history);
    const { aqi } = body;

    try {
      const generated = await generateGroundedChatReply({
        profile,
        aqi,
        planSummary,
        history,
        question,
      });

      const guarded = applyChatGuardrails({
        question,
        rawAnswer: generated.text,
        profile,
        aqi,
      });

      const payload: ChatResponsePayload = {
        answer: guarded.answer,
        citations: guarded.citations,
        provider: generated.provider,
        model: generated.model,
        isFallback: false,
        guardrailApplied: guarded.guardrailApplied,
        disclaimer: MEDICAL_DISCLAIMER,
      };
      return NextResponse.json(payload);
    } catch {
      const fallbackText = buildFallbackChatAnswer(question, profile, aqi);
      const guarded = applyChatGuardrails({
        question,
        rawAnswer: fallbackText,
        profile,
        aqi,
      });

      const payload: ChatResponsePayload = {
        answer: guarded.answer,
        citations: guarded.citations,
        provider: "fallback-template",
        model: "deterministic-rules-v1",
        isFallback: true,
        guardrailApplied: true,
        disclaimer: MEDICAL_DISCLAIMER,
      };
      return NextResponse.json(payload);
    }
  }
);
