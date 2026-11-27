import { NextResponse } from "next/server";
import { resolveLlmCandidates } from "@/lib/llm";

export async function GET() {
  const candidates = resolveLlmCandidates().map((c) => `${c.provider}/${c.modelName}`);
  return NextResponse.json({
    status: "ok",
    app: "SmogWise",
    timestamp: new Date().toISOString(),
    llmCandidates: candidates,
    aqPrimary: "open-meteo",
  });
}
