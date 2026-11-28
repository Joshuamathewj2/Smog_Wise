import { describe, expect, it, vi } from "vitest";
import type { LanguageModel } from "ai";
import {
  buildChatSystemPrompt,
  buildCompactPlanSystemPrompt,
  buildCompactPlanUserPrompt,
  buildCompactRepairPrompt,
  createOllamaProvider,
  createVercelAiProvider,
  extractJsonString,
  generateCompactPlan,
  generateGroundedChatReply,
  parseAndValidateCompactPlanJson,
  parseAndValidatePlanJson,
  resolveLlmProviders,
} from "@/lib/llm";
import type { LlmProvider } from "@/types";
import { TEST_AQI_SEVERE, TEST_PROFILE } from "./fixtures";

const VALID_COMPACT_JSON = JSON.stringify({
  summary: "Delhi US AQI 315 is hazardous; limit brief trips to 14:00-16:00.",
  outdoor: "Keep kids indoors after dusk and wear fitted N95 masks during 14:00-16:00.",
  indoor: "Run a DIY box-fan MERV-13 filter tonight and seal drafty gaps.",
  swapNote: "Taking the metro instead of driving lowers road-corridor exposure.",
});

describe("LLM Providers, Prompt Builders, Parsers & Failover", () => {
  it("resolves provider priority order across LLM_PROVIDER preferences", () => {
    const env = {
      OPENAI_API_KEY: "test-openai",
      GEMINI_API_KEY: "test-gemini",
      ANTHROPIC_API_KEY: "test-anthropic",
      OLLAMA_BASE_URL: "http://127.0.0.1:11434/v1",
    };

    expect(resolveLlmProviders({ ...env, LLM_PROVIDER: "gemini" })[0].provider).toBe("gemini");
    expect(resolveLlmProviders({ ...env, LLM_PROVIDER: "openai" })[0].provider).toBe("openai");
    expect(resolveLlmProviders({ ...env, LLM_PROVIDER: "anthropic" })[0].provider).toBe("anthropic");
    expect(resolveLlmProviders({ ...env, LLM_PROVIDER: "ollama" })[0].provider).toBe("ollama");
    expect(resolveLlmProviders(env)[0].provider).toBe("openai");
  });

  it("calls native Ollama endpoint and throws cleanly on HTTP errors", async () => {
    const okFetch: typeof fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: { content: VALID_COMPACT_JSON } }), { status: 200 })
    );
    const provider = createOllamaProvider("http://127.0.0.1:11434", "llama3.2:1b", okFetch);
    const text = await provider.generateText({
      system: "sys",
      messages: [{ role: "user", content: "hi" }],
      jsonMode: true,
      maxTokens: 120,
      temperature: 0.1,
      timeoutMs: 5000,
    });
    expect(text).toBe(VALID_COMPACT_JSON);

    const badProvider = createOllamaProvider(
      "http://127.0.0.1:11434",
      "llama3.2:1b",
      vi.fn().mockResolvedValue(new Response("err", { status: 500 }))
    );
    await expect(
      badProvider.generateText({
        system: "sys",
        messages: [{ role: "user", content: "hi" }],
        maxTokens: 100,
        temperature: 0.1,
        timeoutMs: 5000,
      })
    ).rejects.toThrow("Ollama HTTP 500");
  });

  it("builds safe plan, repair, and chat prompts across household variants", () => {
    expect(buildCompactPlanSystemPrompt()).toContain("JSON");
    expect(buildCompactPlanUserPrompt(TEST_PROFILE, TEST_AQI_SEVERE)).toContain("Delhi");
    expect(buildCompactRepairPrompt("{bad", "missing field")).toContain("missing field");
    const chatSys = buildChatSystemPrompt(TEST_PROFILE, TEST_AQI_SEVERE, "Keep kids indoors.");
    expect(chatSys).toContain("US AQI 315");
    expect(chatSys).toContain("14:00");

    // Alternative household: no kids, elderly=true, respiratory=false, purifier=true, no planSummary, empty hourly
    const altProfile = {
      ...TEST_PROFILE,
      household: { adults: 2, kids: 0, elderly: true, respiratory: false },
      home: { ...TEST_PROFILE.home, purifier: true },
    };
    const altPrompt = buildCompactPlanUserPrompt(altProfile, TEST_AQI_SEVERE);
    expect(altPrompt).toContain("no kids");
    expect(altPrompt).toContain("elderly");
    expect(altPrompt).toContain("Purifier=YES");

    const altChat = buildChatSystemPrompt(altProfile, { ...TEST_AQI_SEVERE, hourly: [] });
    expect(altChat).toContain("elderly=yes");
    expect(altChat).toContain("purifier=yes");
    expect(altChat).not.toContain("Today's plan:");
  });

  it("extracts and normalizes fenced, object, and array LLM JSON payloads", () => {
    expect(extractJsonString('prefix {"a":1} suffix')).toBe('{"a":1}');
    expect(extractJsonString("plain text")).toBe("plain text");

    const weirdCompact = JSON.stringify({
      summary: ["Delhi US AQI 315 is hazardous;", "stay inside."],
      outdoor: { tip: "Keep kids indoors and wear fitted N95 masks outdoors." },
      indoor: "Run a DIY box-fan MERV-13 filter tonight and seal drafty gaps.",
      swapNote: "Taking the metro instead of driving lowers corridor exposure.",
    });
    expect(parseAndValidateCompactPlanJson(weirdCompact).success).toBe(true);
    expect(parseAndValidateCompactPlanJson("not json").success).toBe(false);
    expect(parseAndValidateCompactPlanJson(JSON.stringify({ summary: "short" })).success).toBe(false);

    const rawWithInvalidSwap = JSON.stringify({
      summary: "Delhi US AQI 315 is hazardous; stay indoors today.",
      routine: [
        { title: "Play timing", timeWindow: null, action: "Stay indoors after dusk today.", why: "Evening inversion rises.", swapKind: "UNKNOWN_KIND" },
        { id: "r2", title: "Mask guidance", action: "Wear fitted N95 masks outdoors.", why: "Cloth masks leak PM2.5." },
      ],
      indoor: [
        { title: "DIY HEPA fan", action: "Run box-fan MERV-13 filter tonight.", why: "Cuts indoor PM2.5.", swapKind: "box_fan_hepa_hack" },
        { title: "Wet mopping", action: "Wet-mop floors instead of dry sweeping.", why: "Prevents PM10 resuspension." },
      ],
      swaps: [
        { title: "Metro commute", action: "Take metro instead of driving car.", why: "Cuts road PM2.5.", swapKind: "car_to_metro" },
        { title: "Covered cooking", action: "Cook covered one-pot meals tonight.", why: "Avoids frying PM2.5.", swapKind: "one_pot_cooking" },
      ],
    });
    const parsedRaw = parseAndValidatePlanJson(rawWithInvalidSwap);
    expect(parsedRaw.success).toBe(true);
    expect(parseAndValidatePlanJson("not json").success).toBe(false);
    expect(parseAndValidatePlanJson("null").success).toBe(false);
    expect(parseAndValidatePlanJson(JSON.stringify({ routine: [null], indoor: "bad", swaps: [] })).success).toBe(false);
    expect(parseAndValidateCompactPlanJson("42").success).toBe(false);
    expect(
      parseAndValidateCompactPlanJson(
        JSON.stringify({ summary: 123, outdoor: { a: 1 }, indoor: "x", swapNote: "y" })
      ).success
    ).toBe(false);
  });

  it("wraps Vercel AI SDK LanguageModel behind createVercelAiProvider", async () => {
    const mockModel = {
      specificationVersion: "v1",
      provider: "mock",
      modelId: "mock-model",
      defaultObjectGenerationMode: "json",
      doGenerate: vi.fn().mockResolvedValue({
        text: VALID_COMPACT_JSON,
        finishReason: "stop",
        usage: { promptTokens: 10, completionTokens: 20 },
        rawCall: { rawPrompt: null, rawSettings: {} },
      }),
      doStream: vi.fn(),
    } as unknown as LanguageModel;

    const wrapped = createVercelAiProvider("mock-sdk", "mock-model", mockModel);
    const out = await wrapped.generateText({
      system: "sys",
      messages: [{ role: "user", content: "hello" }],
      maxTokens: 120,
      temperature: 0.1,
      timeoutMs: 5000,
    });
    expect(out).toBe(VALID_COMPACT_JSON);
  });

  it("supports dependency-injected providers, automatic JSON repair retry, and provider failover", async () => {
    await expect(generateCompactPlan(TEST_PROFILE, TEST_AQI_SEVERE, [])).rejects.toThrow(
      "No LLM provider configured"
    );

    // Single repair retry on initial invalid JSON
    const retryProvider: LlmProvider = {
      provider: "mock-retry",
      modelName: "v1",
      generateText: vi
        .fn()
        .mockResolvedValueOnce("broken output")
        .mockResolvedValueOnce(VALID_COMPACT_JSON),
    };
    const retried = await generateCompactPlan(TEST_PROFILE, TEST_AQI_SEVERE, [retryProvider]);
    expect(retried.repairRetried).toBe(true);
    expect(retried.provider).toBe("mock-retry");

    // Failover from failing provider #1 to healthy provider #2
    const failingProvider: LlmProvider = {
      provider: "bad",
      modelName: "m0",
      generateText: vi.fn().mockRejectedValue(new Error("timeout")),
    };
    const healthyProvider: LlmProvider = {
      provider: "good",
      modelName: "m1",
      generateText: vi.fn().mockResolvedValue(VALID_COMPACT_JSON),
    };
    const recovered = await generateCompactPlan(TEST_PROFILE, TEST_AQI_SEVERE, [
      failingProvider,
      healthyProvider,
    ]);
    expect(recovered.provider).toBe("good");
    expect(recovered.repairRetried).toBe(false);

    // Exhausted invalid JSON throws
    const alwaysBad: LlmProvider = {
      provider: "bad-json",
      modelName: "m2",
      generateText: vi.fn().mockResolvedValue("{}"),
    };
    await expect(generateCompactPlan(TEST_PROFILE, TEST_AQI_SEVERE, [alwaysBad])).rejects.toThrow(
      "invalid JSON after retry"
    );
  });

  it("handles chat generation, empty text failover, and provider errors via DI", async () => {
    const baseReq = {
      profile: TEST_PROFILE,
      aqi: TEST_AQI_SEVERE,
      history: [{ role: "user" as const, content: "Hi" }],
      question: "Safe at 4 pm?",
    };

    await expect(generateGroundedChatReply(baseReq, [])).rejects.toThrow(
      "No LLM provider configured"
    );

    const emptyProvider: LlmProvider = {
      provider: "empty",
      modelName: "m0",
      generateText: vi.fn().mockResolvedValue("ok"),
    };
    const goodChat: LlmProvider = {
      provider: "gemini-mock",
      modelName: "flash",
      generateText: vi
        .fn()
        .mockResolvedValue("At US AQI 315 in Delhi, keep your 6-year-old indoors at 4 pm."),
    };
    const reply = await generateGroundedChatReply(baseReq, [emptyProvider, goodChat]);
    expect(reply.provider).toBe("gemini-mock");
    expect(reply.text).toContain("315");

    const brokenChat: LlmProvider = {
      provider: "broken",
      modelName: "m1",
      generateText: vi.fn().mockRejectedValue(new Error("503")),
    };
    await expect(generateGroundedChatReply(baseReq, [brokenChat])).rejects.toThrow("503");
  });
});
