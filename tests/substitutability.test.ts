import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createResilientAqiProvider,
  fallbackAqiProvider,
  openMeteoAqiProvider,
  openMeteoCityGeocoder,
  waqiAqiProvider,
} from "@/lib/aqi";
import {
  computeSwapImpact,
  createSwapStrategyRegistry,
  getDefaultSwapMetadata,
} from "@/lib/impact";
import { createOllamaProvider, generateCompactPlan } from "@/lib/llm";
import type { AirQualityProvider, LlmProvider, SwapStrategy } from "@/types";
import { TEST_AQI_SEVERE, TEST_PROFILE } from "./fixtures";

describe("SOLID Liskov Substitution (LSP), Open/Closed (OCP) & Interface Segregation (ISP)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("LSP: every AirQualityProvider implementation honors the identical AqiData contract", async () => {
    vi.stubEnv("WAQI_TOKEN", "test-waqi-token");

    const openMeteoMock: typeof fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          utc_offset_seconds: 19800,
          timezone: "Asia/Kolkata",
          current: { time: "2026-11-28T08:00", us_aqi: 210, pm2_5: 160, pm10: 190, nitrogen_dioxide: 60 },
          hourly: { time: ["2026-11-28T08:00", "2026-11-28T14:00"], us_aqi: [210, 155], pm2_5: [160, 65] },
        }),
        { status: 200 }
      )
    );

    const waqiMock: typeof fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          status: "ok",
          data: {
            aqi: 195,
            city: { name: "Delhi" },
            time: { iso: "2026-11-28T03:00:00Z" },
            iaqi: { pm25: { v: 145 }, pm10: { v: 185 }, no2: { v: 52 } },
          },
        }),
        { status: 200 }
      )
    );

    const implementations: { provider: AirQualityProvider; fetchFn?: typeof fetch }[] = [
      { provider: openMeteoAqiProvider, fetchFn: openMeteoMock },
      { provider: waqiAqiProvider, fetchFn: waqiMock },
      { provider: fallbackAqiProvider },
    ];

    for (const { provider, fetchFn } of implementations) {
      const result = await provider.fetchAqi(28.61, 77.2, "Delhi", { fetchFn });
      expect(result.city).toBe("Delhi");
      expect(result.aqiUS).toBeGreaterThanOrEqual(0);
      expect(result.pm25).toBeGreaterThanOrEqual(0);
      expect(result.timestamp).toBeTruthy();
      expect(result.sourceLabel).toBeTruthy();
      expect(result.bestWindow.startLabel).toMatch(/^\d{2}:\d{2}$/);
    }

    // Resilient chain falls over seamlessly across substitutable providers
    const failingProvider: AirQualityProvider = {
      name: "failing",
      fetchAqi: () => Promise.reject(new Error("down")),
    };
    const chain = createResilientAqiProvider([failingProvider, fallbackAqiProvider]);
    const recovered = await chain.fetchAqi(28.61, 77.2, "Delhi");
    expect(recovered.isFallback).toBe(true);

    // Exhausted chain still safely degrades to labeled fallback
    const allFailChain = createResilientAqiProvider([failingProvider]);
    expect((await allFailChain.fetchAqi(28.61, 77.2, "Delhi")).isFallback).toBe(true);

    // WAQI provider throws cleanly when token is absent
    vi.stubEnv("WAQI_TOKEN", "");
    await expect(waqiAqiProvider.fetchAqi(28.61, 77.2, "Delhi")).rejects.toThrow("WAQI backup");
  });

  it("ISP: openMeteoCityGeocoder exposes narrow geocoding operations independent of AQI feeds", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              results: [{ id: 1, name: "Delhi", country: "India", latitude: 28.61, longitude: 77.2 }],
            }),
            { status: 200 }
          )
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ address: { city: "Delhi", country: "India" } }), { status: 200 })
        )
    );

    const found = await openMeteoCityGeocoder.searchCities("Delhi");
    expect(found[0].name).toBe("Delhi");
    const rev = await openMeteoCityGeocoder.reverseGeocode(28.61, 77.2);
    expect(rev.name).toBe("Delhi");
  });

  it("OCP: registers a brand-new custom SwapStrategy without modifying the Impact Engine dispatcher", () => {
    const customStrategy: SwapStrategy = {
      kind: "electric_auto_pool",
      computeImpact: () => ({
        pm25AvoidedUg: 25.5,
        outdoorMinSaved: 15,
        co2SavedKg: 1.85,
        moneySavedInr: 45,
        method: "Custom electric auto pool formula",
        constantsUsed: ["EV_AUTO=0.045 kg CO2e/pkm"],
        source: "Custom test factor",
        sensitivityNote: "Test sensitivity",
      }),
      getMetadata: () => ({
        label: "Share electric auto to metro station",
        from: "Solo petrol cab",
        to: "Shared e-auto",
      }),
    };

    const extendedRegistry = createSwapStrategyRegistry([customStrategy]);
    const impact = computeSwapImpact("electric_auto_pool", TEST_PROFILE, TEST_AQI_SEVERE, extendedRegistry);
    const meta = getDefaultSwapMetadata("electric_auto_pool", TEST_PROFILE, TEST_AQI_SEVERE, extendedRegistry);
    expect(impact.co2SavedKg).toBe(1.85);
    expect(meta.to).toBe("Shared e-auto");

    // Unknown kind falls back safely to batch_errands
    expect(computeSwapImpact("unknown_future_swap", TEST_PROFILE, TEST_AQI_SEVERE).co2SavedKg).toBeGreaterThan(0);
    expect(getDefaultSwapMetadata("unknown_future_swap", TEST_PROFILE, TEST_AQI_SEVERE).to).toBe("Batched trip");
  });

  it("LSP: any LlmProvider implementation (Ollama adapter or plain object fake) plugs seamlessly into generateCompactPlan", async () => {
    const validJson = JSON.stringify({
      summary: "Delhi US AQI 315 is hazardous; limit outdoor trips to 14:00-16:00.",
      outdoor: "Keep kids indoors after dusk and wear fitted N95 masks outdoors.",
      indoor: "Run a DIY box-fan MERV-13 filter tonight and seal drafty gaps.",
      swapNote: "Taking the metro instead of driving lowers corridor PM2.5 exposure.",
    });

    const providers: LlmProvider[] = [
      createOllamaProvider(
        "http://127.0.0.1:11434",
        "llama3.2:1b",
        vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: { content: validJson } }), { status: 200 }))
      ),
      {
        provider: "plain-fake",
        modelName: "contract-v1",
        generateText: async () => validJson,
      },
    ];

    for (const provider of providers) {
      const res = await generateCompactPlan(TEST_PROFILE, TEST_AQI_SEVERE, [provider]);
      expect(res.compact.summary).toContain("315");
      expect(res.repairRetried).toBe(false);
    }
  });
});
