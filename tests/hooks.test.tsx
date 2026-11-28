import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { COMMUNITY_STORAGE_KEY, PROFILE_STORAGE_KEY } from "@/constants/defaults";
import {
  useAqiData,
  useChat,
  useCitySearch,
  useGeolocation,
  useLocalPreferences,
  usePlan,
} from "@/hooks";
import { TEST_AQI_SEVERE, TEST_PROFILE, createTestPlan } from "./fixtures";

describe("Custom React Hooks", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("useLocalPreferences hydrates localStorage, ignores corruption, updates city, and adds/upvotes tips", () => {
    localStorage.setItem(
      PROFILE_STORAGE_KEY,
      JSON.stringify({ ...TEST_PROFILE, city: "Lahore", lat: 31.52, lon: 74.35 })
    );
    localStorage.setItem(
      COMMUNITY_STORAGE_KEY,
      JSON.stringify([
        {
          id: "t1",
          colony: "Block A",
          city: "Lahore",
          authorLabel: "Parent",
          category: "carpool",
          tip: "Morning carpool",
          createdAt: "2026-11-28T00:00:00Z",
          isExample: false,
          upvotes: 2,
        },
      ])
    );

    const { result } = renderHook(() => useLocalPreferences());
    expect(result.current.selectedCity.name).toBe("Lahore");
    expect(result.current.communityTips[0].upvotes).toBe(2);

    act(() => {
      result.current.upvoteTip("t1");
    });
    expect(result.current.communityTips[0].upvotes).toBe(3);

    act(() => {
      result.current.addCommunityTip({
        colony: "Sector 15",
        city: "Delhi",
        authorLabel: "Local",
        category: "indoor-hack",
        tip: "Sealed balcony doors with foam tape",
      });
    });
    expect(result.current.communityTips[0].colony).toBe("Sector 15");

    act(() => {
      result.current.selectCity({
        id: "milan",
        name: "Milan",
        country: "Italy",
        lat: 45.46,
        lon: 9.19,
      });
    });
    expect(result.current.profile.city).toBe("Milan");

    act(() => {
      result.current.loadDemoPreset();
    });
    expect(result.current.selectedCity.name).toBe("Delhi");

    // Corrupted JSON & storage quota write failures are handled gracefully
    localStorage.setItem(PROFILE_STORAGE_KEY, "{bad-json");
    const setItemSpy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    const { result: safeRes } = renderHook(() => useLocalPreferences());
    expect(safeRes.current.selectedCity.name).toBe("Delhi");
    act(() => {
      safeRes.current.addCommunityTip({
        colony: "Block Z",
        city: "Delhi",
        authorLabel: "Parent",
        category: "carpool",
        tip: "Carpooling even when storage quota is full",
      });
      safeRes.current.upvoteTip("seed-1");
    });
    setItemSpy.mockRestore();
  });

  it("useAqiData fetches AQI, exposes lastUpdatedLabel, and handles errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(new Response(JSON.stringify(TEST_AQI_SEVERE), { status: 200 }))
        .mockResolvedValueOnce(new Response(JSON.stringify({ error: "API error" }), { status: 500 }))
    );

    const delhiCity = { id: "delhi", name: "Delhi", country: "India", lat: 28.61, lon: 77.2 };
    const { result } = renderHook(() => useAqiData(delhiCity));
    await waitFor(() => expect(result.current.loadingAqi).toBe(false));
    expect(result.current.aqi?.aqiUS).toBe(315);
    expect(result.current.lastUpdatedLabel).not.toBe("—");

    await act(async () => {
      await result.current.refreshAqi();
    });
    expect(result.current.aqiError).toBe("API error");
  });

  it("usePlan generates a plan, toggles swaps, clears state, and reports errors", async () => {
    const plan = createTestPlan();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ plan, aqi: TEST_AQI_SEVERE }), { status: 200 })
        )
        .mockResolvedValueOnce(new Response(JSON.stringify({ error: "Validation failed" }), { status: 400 }))
        .mockRejectedValueOnce(new Error("network down"))
    );

    const { result } = renderHook(() => usePlan());
    expect(await result.current.buildPlan(TEST_PROFILE, null)).toBe(false);

    const onAqi = vi.fn();
    await act(async () => {
      const ok = await result.current.buildPlan(TEST_PROFILE, TEST_AQI_SEVERE, onAqi);
      expect(ok).toBe(true);
    });
    expect(onAqi).toHaveBeenCalledTimes(1);
    expect(result.current.allSwaps.length).toBeGreaterThan(0);

    const swapId = result.current.allSwaps[0].id;
    act(() => result.current.toggleSwap(swapId));
    expect(result.current.selectedSwaps).toHaveLength(1);

    act(() => result.current.toggleSwap(swapId));
    expect(result.current.selectedSwaps).toHaveLength(0);

    await act(async () => {
      const ok = await result.current.buildPlan(TEST_PROFILE, TEST_AQI_SEVERE);
      expect(ok).toBe(false);
    });
    expect(result.current.planError).toBe("Validation failed");

    await act(async () => {
      const ok = await result.current.buildPlan(TEST_PROFILE, TEST_AQI_SEVERE);
      expect(ok).toBe(false);
    });
    expect(result.current.planError).toContain("network down");

    act(() => result.current.clearPlan());
    expect(result.current.plan).toBeNull();
  });

  it("useChat sends grounded questions and surfaces error states", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              answer: "Keep kids indoors at 4 pm (US AQI 315).",
              citations: ["Open-Meteo: Delhi US AQI 315"],
              provider: "gemini",
              model: "flash",
              isFallback: false,
              guardrailApplied: false,
              disclaimer: "Not medical advice",
            }),
            { status: 200 }
          )
        )
        .mockResolvedValueOnce(new Response(JSON.stringify({ error: "Rate limited" }), { status: 429 }))
        .mockRejectedValueOnce(new Error("offline"))
    );

    const { result } = renderHook(() => useChat(TEST_PROFILE, TEST_AQI_SEVERE, "Summary"));
    expect(result.current.starterQuestions).toHaveLength(3);

    // Adult-only household produces adult walk starter question
    const { result: adultChat } = renderHook(() =>
      useChat(
        { ...TEST_PROFILE, household: { ...TEST_PROFILE.household, kids: 0 } },
        TEST_AQI_SEVERE,
        "Summary"
      )
    );
    expect(adultChat.current.starterQuestions[0]).toContain("outdoor walk");

    await act(async () => {
      await result.current.askQuestion("Is 4 pm safe?");
    });
    expect(result.current.messages).toHaveLength(2);
    expect(result.current.messages[1].content).toContain("315");

    await act(async () => {
      await result.current.askQuestion("Another question?");
    });
    expect(result.current.error).toBe("Rate limited");

    await act(async () => {
      await result.current.askQuestion("Third question?");
    });
    expect(result.current.error).toContain("Network error");
  });

  it("useGeolocation handles missing API, permission denied, generic error, and success", async () => {
    Object.defineProperty(navigator, "geolocation", { value: undefined, configurable: true });
    const { result } = renderHook(() => useGeolocation());
    act(() => result.current.detectLocation(vi.fn()));
    expect(result.current.geoError).toContain("unavailable");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            results: [{ id: "1", name: "Delhi", country: "India", lat: 28.61, lon: 77.2 }],
          }),
          { status: 200 }
        )
      )
    );

    const onResolved = vi.fn();
    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition: (ok: PositionCallback) =>
          ok({ coords: { latitude: 28.61, longitude: 77.2 } } as GeolocationPosition),
      },
      configurable: true,
    });
    act(() => result.current.detectLocation(onResolved));
    await waitFor(() => expect(onResolved).toHaveBeenCalledTimes(1));

    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition: (_ok: PositionCallback, fail: PositionErrorCallback) =>
          fail({ code: 1, PERMISSION_DENIED: 1 } as GeolocationPositionError),
      },
      configurable: true,
    });
    act(() => result.current.detectLocation(vi.fn()));
    expect(result.current.geoError).toContain("permission denied");

    // Non-permission geolocation error + clearGeoError
    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition: (_ok: PositionCallback, fail: PositionErrorCallback) =>
          fail({ code: 2, PERMISSION_DENIED: 1 } as GeolocationPositionError),
      },
      configurable: true,
    });
    act(() => result.current.detectLocation(vi.fn()));
    expect(result.current.geoError).toContain("Could not detect location");
    act(() => result.current.clearGeoError());
    expect(result.current.geoError).toBeNull();

    // Reverse geocode fetch failure + empty results fallback
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(new Response(JSON.stringify({ results: [] }), { status: 200 }))
        .mockRejectedValueOnce(new Error("geo down"))
    );
    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition: (ok: PositionCallback) =>
          ok({ coords: { latitude: 12.97, longitude: 77.59 } } as GeolocationPosition),
      },
      configurable: true,
    });
    const onFallbackResolved = vi.fn();
    act(() => result.current.detectLocation(onFallbackResolved));
    await waitFor(() =>
      expect(onFallbackResolved).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Current Location" })
      )
    );
    act(() => result.current.detectLocation(vi.fn()));
    await waitFor(() => expect(result.current.geoError).toContain("Could not resolve coordinates"));
  });

  it("useCitySearch handles manual submit, debounced autocomplete, cached results, and errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              results: [{ id: "2", name: "Pune", country: "India", lat: 18.52, lon: 73.85 }],
            }),
            { status: 200 }
          )
        )
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              results: [{ id: "3", name: "Jaipur", country: "India", lat: 26.91, lon: 75.78 }],
            }),
            { status: 200 }
          )
        )
        .mockResolvedValueOnce(new Response(JSON.stringify({ error: "Upstream fail" }), { status: 502 }))
        .mockRejectedValueOnce(new Error("offline"))
        .mockResolvedValueOnce(new Response(JSON.stringify({ results: [] }), { status: 200 }))
        .mockRejectedValueOnce(new Error("offline2"))
    );

    const { result } = renderHook(() => useCitySearch("Delhi"));
    act(() => result.current.setQuery("a"));
    await act(async () => {
      await result.current.submitManualSearch(vi.fn());
    });
    expect(result.current.searchError).toContain("at least 2 letters");

    const onSelect = vi.fn();
    act(() => result.current.setQuery("Pune"));
    await act(async () => {
      await result.current.submitManualSearch(onSelect);
    });
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ name: "Pune" }));

    // Let debounce fire for autocomplete success, then submitManualSearch uses cached result
    act(() => result.current.setQuery("Jaipur"));
    await waitFor(() => expect(result.current.results).toHaveLength(1), { timeout: 2000 });
    await act(async () => {
      await result.current.submitManualSearch(onSelect);
    });
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ name: "Jaipur" }));

    // Debounced HTTP error
    act(() => result.current.setQuery("Mumbai"));
    await waitFor(() => expect(result.current.searchError).toBe("Upstream fail"), { timeout: 2000 });

    // Debounced network error
    act(() => result.current.setQuery("Chennai"));
    await waitFor(() => expect(result.current.searchError).toContain("Network error"), {
      timeout: 2000,
    });

    // Manual submit with zero matches & manual submit with network error
    act(() => result.current.clearSearch());
    act(() => result.current.setQuery("Nowhereville"));
    await act(async () => {
      await result.current.submitManualSearch(vi.fn());
    });
    expect(result.current.searchError).toContain("No city found");

    await act(async () => {
      await result.current.submitManualSearch(vi.fn());
    });
    expect(result.current.searchError).toContain("unavailable");
  });
});
