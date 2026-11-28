import { NextResponse } from "next/server";
import { resolveLlmProviders } from "@/lib/llm";

export async function GET() {
  const candidates = resolveLlmProviders().map((c) => `${c.provider}/${c.modelName}`);
  return NextResponse.json({
    status: "ok",
    app: "SmogWise",
    timestamp: new Date().toISOString(),
    llmCandidates: candidates,
    aqPrimary: "open-meteo",
  });
}
