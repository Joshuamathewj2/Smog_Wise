import { NextRequest, NextResponse } from "next/server";
import { fetchAirQuality } from "@/lib/aqi";
import { buildDeterministicFallbackPlan, hydrateCompactPlanFromLlm } from "@/lib/fallback-plan";
import { generateCompactPlan } from "@/lib/llm";
import { PlanRequestSchema } from "@/lib/schemas";

export async function POST(req: NextRequest) {
  const t0 = Date.now();
  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
  }

  const parsed = PlanRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid profile or AQI payload",
        details: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
      },
      { status: 400 }
    );
  }

  const { profile, forceFallback } = parsed.data;
  const aqi =
    parsed.data.aqi ?? (await fetchAirQuality(profile.lat, profile.lon, profile.city));

  if (forceFallback) {
    const fallback = buildDeterministicFallbackPlan(
      profile,
      aqi,
      "Fallback requested by test flag",
      Date.now() - t0
    );
    return NextResponse.json({ plan: fallback, aqi });
  }

  try {
    const generated = await generateCompactPlan(profile, aqi);
    const plan = hydrateCompactPlanFromLlm({
      compact: generated.compact,
      profile,
      aqi,
      provider: generated.provider,
      model: generated.model,
      repairRetried: generated.repairRetried,
      latencyMs: Date.now() - t0,
    });
    return NextResponse.json({ plan, aqi });
  } catch (err) {
    const reason = err instanceof Error ? err.message : "LLM unavailable";
    const fallback = buildDeterministicFallbackPlan(profile, aqi, reason, Date.now() - t0);
    return NextResponse.json({ plan: fallback, aqi });
  }
}
