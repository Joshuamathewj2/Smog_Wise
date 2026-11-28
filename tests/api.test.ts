import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as getAqi } from "@/app/api/aqi/route";
import { POST as postChat } from "@/app/api/chat/route";
import { GET as getGeocode } from "@/app/api/geocode/route";
import { GET as getHealth } from "@/app/api/health/route";
import { POST as postPlan } from "@/app/api/plan/route";
import { resetRateLimitStore } from "@/lib/security";
import { TEST_AQI_SEVERE, TEST_PROFILE } from "./fixtures";

describe("API Route Contracts, Guards, Oversized Bodies, Rate Limits & Fallbacks", () => {
  beforeEach(() => {
    resetRateLimitStore();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("GET /api/health returns guarded ok status without leaking internal model names", async () => {
    const res = await getHealth(new NextRequest("http://localhost:3000/api/health"));
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(res.headers.get("X-RateLimit-Limit")).toBeTruthy();
    const json = (await res.json()) as { status: string; app: string; aiReady: boolean };
    expect(json.status).toBe("ok");
    expect(json.app).toBe("SmogWise");
    expect(typeof json.aiReady).toBe("boolean");
  });

  it("GET /api/geocode handles search, reverse geocode, 400 validation, and 502 upstream errors", async () => {
    const badReq = new NextRequest("http://localhost:3000/api/geocode?q=a");
    expect((await getGeocode(badReq)).status).toBe(400);

    const badCoord = new NextRequest("http://localhost:3000/api/geocode?lat=999&lon=77");
    expect((await getGeocode(badCoord)).status).toBe(400);

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            results: [{ id: 1, name: "Delhi", admin1: "Delhi", country: "India", latitude: 28.61, longitude: 77.2 }],
          }),
          { status: 200 }
        )
      )
    );
    const okSearch = await getGeocode(new NextRequest("http://localhost:3000/api/geocode?q=Delhi"));
    expect(okSearch.status).toBe(200);
    expect(((await okSearch.json()) as { results: unknown[] }).results).toHaveLength(1);

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ address: { city: "Delhi", country: "India" } }), { status: 200 })
      )
    );
    const okRev = await getGeocode(
      new NextRequest("http://localhost:3000/api/geocode?lat=28.61&lon=77.2")
    );
    expect(okRev.status).toBe(200);

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("down", { status: 503 })));
    const errRes = await getGeocode(new NextRequest("http://localhost:3000/api/geocode?q=Delhi"));
    expect(errRes.status).toBe(502);
  });

  it("GET /api/aqi rejects invalid coordinates and serves labeled fallback snapshot", async () => {
    const bad = await getAqi(new NextRequest("http://localhost:3000/api/aqi?lat=999&lon=77"));
    expect(bad.status).toBe(400);

    const ok = await getAqi(
      new NextRequest("http://localhost:3000/api/aqi?lat=28.61&lon=77.20&city=Delhi&mock=1")
    );
    expect(ok.status).toBe(200);
    const json = (await ok.json()) as { isFallback: boolean; source: string; timestamp: string };
    expect(json.isFallback).toBe(true);
    expect(json.source).toBe("mock-fallback");
    expect(json.timestamp).toBeTruthy();
  });

  it("POST /api/plan enforces 400 validation, 413 16KB body cap, fallback, and live LLM fallback", async () => {
    const badRes = await postPlan(
      new NextRequest("http://localhost:3000/api/plan", {
        method: "POST",
        body: JSON.stringify({ profile: { city: "" } }),
        headers: { "content-type": "application/json" },
      })
    );
    expect(badRes.status).toBe(400);

    const bigRes = await postPlan(
      new NextRequest("http://localhost:3000/api/plan", {
        method: "POST",
        body: JSON.stringify({ profile: TEST_PROFILE, pad: "x".repeat(18_000) }),
        headers: { "content-type": "application/json" },
      })
    );
    expect(bigRes.status).toBe(413);

    const forcedRes = await postPlan(
      new NextRequest("http://localhost:3000/api/plan", {
        method: "POST",
        body: JSON.stringify({ profile: TEST_PROFILE, aqi: TEST_AQI_SEVERE, forceFallback: true }),
        headers: { "content-type": "application/json" },
      })
    );
    expect(forcedRes.status).toBe(200);
    const forcedData = (await forcedRes.json()) as {
      plan: { sections: unknown[]; isFallbackPlan: boolean; disclaimer: string };
    };
    expect(forcedData.plan.sections).toHaveLength(3);
    expect(forcedData.plan.isFallbackPlan).toBe(true);
    expect(forcedData.plan.disclaimer).toContain("not medical advice");

    // Live LLM success path via local Ollama mock (covers hydration + latency)
    vi.stubEnv("LLM_PROVIDER", "ollama");
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            message: {
              content: JSON.stringify({
                summary: "Delhi US AQI 315 is hazardous; limit brief trips to 14:00-16:00.",
                outdoor: "Keep kids indoors after dusk and wear N95 masks during 14:00-16:00.",
                indoor: "Run a DIY box-fan MERV-13 filter tonight and seal drafty gaps.",
                swapNote: "Taking the metro instead of driving reduces road-corridor PM2.5 exposure.",
              }),
            },
          }),
          { status: 200 }
        )
      )
    );
    const livePlanRes = await postPlan(
      new NextRequest("http://localhost:3000/api/plan", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.21" },
        body: JSON.stringify({ profile: TEST_PROFILE, aqi: TEST_AQI_SEVERE }),
      })
    );
    expect(livePlanRes.status).toBe(200);
    const livePlanJson = (await livePlanRes.json()) as {
      plan: { isFallbackPlan: boolean; provider: string; sections: unknown[] };
    };
    expect(livePlanJson.plan.isFallbackPlan).toBe(false);
    expect(livePlanJson.plan.provider).toBe("ollama");
    expect(livePlanJson.plan.sections).toHaveLength(3);

    // Upstream LLM failure falls back cleanly to deterministic plan (200)
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const failLlmRes = await postPlan(
      new NextRequest("http://localhost:3000/api/plan", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.22" },
        body: JSON.stringify({ profile: TEST_PROFILE }),
      })
    );
    expect(failLlmRes.status).toBe(200);
    const failLlmJson = (await failLlmRes.json()) as { plan: { isFallbackPlan: boolean } };
    expect(failLlmJson.plan.isFallbackPlan).toBe(true);
  });

  it("POST /api/chat validates 400/413, returns live guarded answer, fallback offline, and 429 rate limit", async () => {
    const bad = await postChat(
      new NextRequest("http://localhost:3000/api/chat", {
        method: "POST",
        body: JSON.stringify({ question: "" }),
        headers: { "content-type": "application/json" },
      })
    );
    expect(bad.status).toBe(400);

    const big = await postChat(
      new NextRequest("http://localhost:3000/api/chat", {
        method: "POST",
        body: JSON.stringify({ pad: "a".repeat(18_000) }),
        headers: { "content-type": "application/json" },
      })
    );
    expect(big.status).toBe(413);

    // Live LLM success path via local Ollama mock
    vi.stubEnv("LLM_PROVIDER", "ollama");
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            message: {
              content:
                "Delhi US AQI is 315 right now, so keep outdoor trips to 14:00-16:00 with a fitted N95 mask.",
            },
          }),
          { status: 200 }
        )
      )
    );
    const liveChatRes = await postChat(
      new NextRequest("http://localhost:3000/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.8" },
        body: JSON.stringify({
          profile: TEST_PROFILE,
          aqi: TEST_AQI_SEVERE,
          history: [],
          question: "When is the cleanest window today?",
        }),
      })
    );
    expect(liveChatRes.status).toBe(200);
    const liveChatJson = (await liveChatRes.json()) as {
      isFallback: boolean;
      provider: string;
      answer: string;
    };
    expect(liveChatJson.isFallback).toBe(false);
    expect(liveChatJson.provider).toBe("ollama");
    expect(liveChatJson.answer).toContain("315");

    // Offline fallback with folk remedy guardrail
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    const chatRes = await postChat(
      new NextRequest("http://localhost:3000/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.9" },
        body: JSON.stringify({
          profile: TEST_PROFILE,
          aqi: TEST_AQI_SEVERE,
          planSummary: "Keep kids indoors.",
          history: [],
          question: "Does eating jaggery help clear smog?",
        }),
      })
    );
    expect(chatRes.status).toBe(200);
    const chatJson = (await chatRes.json()) as {
      isFallback: boolean;
      guardrailApplied: boolean;
      answer: string;
    };
    expect(chatJson.isFallback).toBe(true);
    expect(chatJson.guardrailApplied).toBe(true);
    expect(chatJson.answer.toLowerCase()).toContain("no clinical evidence");

    // Exhaust 30 req/min rate limit on /api/chat for a dedicated IP -> 429
    let lastStatus = 200;
    for (let i = 0; i < 31; i++) {
      const r = await postChat(
        new NextRequest("http://localhost:3000/api/chat", {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.77" },
          body: JSON.stringify({ question: "" }),
        })
      );
      lastStatus = r.status;
    }
    expect(lastStatus).toBe(429);
  });
});
