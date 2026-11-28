/**
 * GET /api/health — Guarded service readiness check without leaking internal provider keys/models.
 */

import { NextResponse } from "next/server";
import { API_RATE_LIMITS } from "@/constants/security";
import { resolveLlmProviders } from "@/lib/llm";
import { withApiGuards } from "@/lib/security";

export const GET = withApiGuards(
  {
    allowedMethods: ["GET"],
    rateLimit: API_RATE_LIMITS.health,
  },
  async () => {
    const aiReady = resolveLlmProviders().length > 0;
    return NextResponse.json({
      status: "ok",
      app: "SmogWise",
      timestamp: new Date().toISOString(),
      aiReady,
      aqPrimary: "open-meteo",
    });
  }
);
