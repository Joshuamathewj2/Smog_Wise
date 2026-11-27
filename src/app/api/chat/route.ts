import { NextRequest, NextResponse } from "next/server";
import { applyChatGuardrails, buildFallbackChatAnswer } from "@/lib/fallback-plan";
import { generateGroundedChatReply } from "@/lib/llm";
import { MEDICAL_DISCLAIMER } from "@/lib/prompts";
import { ChatRequestSchema } from "@/lib/schemas";
import type { ChatResponsePayload } from "@/lib/types";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
  }

  const parsed = ChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid chat request payload",
        details: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
      },
      { status: 400 }
    );
  }

  const { profile, aqi, planSummary, history, question } = parsed.data;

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
