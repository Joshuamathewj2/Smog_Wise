/**
 * POST /api/plan — Zod-validated 3-part daily smog plan with deterministic Impact Engine swaps.
 */

import { NextResponse } from "next/server";
import { API_MAX_BODY_BYTES, API_RATE_LIMITS } from "@/constants/security";
import { fetchAirQuality } from "@/lib/aqi";
import { generateCompactPlan } from "@/lib/llm";
import { buildDeterministicFallbackPlan, hydrateCompactPlanFromLlm } from "@/lib/plan";
import { PlanRequestSchema } from "@/lib/schemas";
import { sanitizeProfile, withApiGuards } from "@/lib/security";

export const POST = withApiGuards(
  {
    allowedMethods: ["POST"],
    rateLimit: API_RATE_LIMITS.plan,
    maxBodyBytes: API_MAX_BODY_BYTES,
    bodySchema: PlanRequestSchema,
    invalidBodyMessage: "Invalid profile or AQI payload.",
  },
  async ({ body }) => {
    const t0 = Date.now();
    const profile = sanitizeProfile(body.profile);
    const aqi =
      body.aqi ?? (await fetchAirQuality(profile.lat, profile.lon, profile.city));

    if (body.forceFallback) {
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
    } catch {
      const fallback = buildDeterministicFallbackPlan(
        profile,
        aqi,
        "Upstream AI provider unavailable",
        Date.now() - t0
      );
      return NextResponse.json({ plan: fallback, aqi });
    }
  }
);
