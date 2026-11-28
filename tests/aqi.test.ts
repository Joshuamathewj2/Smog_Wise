import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildMockAqi,
  classifyUsAqi,
  computeTrend,
  computeWindows,
  extractHourLabel,
  extractHourNumber,
  fetchAirQuality,
  fetchWaqiBackup,
  openMeteoAqiProvider,
  reverseGeocode,
  searchCities,
} from "@/lib/aqi";
import type { HourlyAqiPoint } from "@/types";

describe("AQI Classification, Windows, Fetching & Geocoding", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("classifies all 6 US EPA AQI tiers accurately", () => {
    expect(classifyUsAqi(25).severity).toBe("good");
    expect(classifyUsAqi(80).severity).toBe("moderate");
    expect(classifyUsAqi(125).severity).toBe("sensitive");
    expect(classifyUsAqi(175).severity).toBe("unhealthy");
    expect(classifyUsAqi(250).severity).toBe("very-unhealthy");
    expect(classifyUsAqi(350).severity).toBe("hazardous");
  });

  it("extracts hour labels and numeric hours cleanly with fallback", () => {
    expect(extractHourLabel("2026-11-28T14:00")).toBe("14:00");
    expect(extractHourLabel("14:00")).toBe("14:00");
    expect(extractHourNumber("09:00")).toBe(9);
    expect(extractHourNumber("invalid")).toBe(12);
  });

  it("computes rising, falling, and steady 3-hour AQI trends", () => {
    const rising: HourlyAqiPoint[] = [
      { time: "2026-11-28T10:00", hourLabel: "10:00", aqiUS: 100, pm25: 35 },
      { time: "2026-11-28T11:00", hourLabel: "11:00", aqiUS: 120, pm25: 50 },
      { time: "2026-11-28T12:00", hourLabel: "12:00", aqiUS: 135, pm25: 60 },
      { time: "2026-11-28T13:00", hourLabel: "13:00", aqiUS: 145, pm25: 70 },
    ];
    expect(computeTrend(100, rising, "2026-11-28T10:00")).toBe("rising");
    expect(computeTrend(160, rising, "2026-11-28T10:00")).toBe("falling");
    expect(computeTrend(130, rising, "2026-11-28T10:00")).toBe("steady");
    expect(computeTrend(100, rising.slice(0, 2))).toBe("steady");
    expect(computeTrend(100, rising, "2026-11-28T13:00")).toBe("steady");
  });

  it("computes default windows when hourly data is empty and handles night-only points", () => {
    const empty = computeWindows([], 180, 110);
    expect(empty.bestWindow.startLabel).toBe("12:00");
    expect(empty.peakWindow.hourLabel).toBe("20:00");

    const nightOnly: HourlyAqiPoint[] = [
      { time: "2026-11-28T22:00", hourLabel: "22:00", aqiUS: 250, pm25: 200 },
      { time: "2026-11-28T23:00", hourLabel: "23:00", aqiUS: 280, pm25: 230 },
    ];
    const nightRes = computeWindows(nightOnly, 250, 200);
    expect(nightRes.bestWindow.startLabel).toBe("22:00");
    expect(nightRes.bestWindow.endLabel).toBe("00:00");
    expect(nightRes.peakWindow.hourLabel).toBe("23:00");
  });

  it("fetches and parses live Open-Meteo AQI responses cleanly", async () => {
    const mockFetch: typeof fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          utc_offset_seconds: 19800,
          timezone: "Asia/Kolkata",
          current: {
            time: "2026-11-28T08:00",
            us_aqi: 241,
            pm2_5: 231.2,
            pm10: 250.5,
            nitrogen_dioxide: 68.4,
            ozone: 31.1,
          },
          hourly: {
            time: ["2026-11-28T08:00", "2026-11-28T14:00", "2026-11-28T15:00", "2026-11-28T22:00"],
            us_aqi: [241, 180, 178, 260],
            pm2_5: [231, 95, 93, 252],
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );

    const aqi = await openMeteoAqiProvider.fetchAqi(28.61, 77.2, "Delhi", { fetchFn: mockFetch });
    expect(aqi.source).toBe("open-meteo");
    expect(aqi.isFallback).toBe(false);
    expect(aqi.aqiUS).toBe(241);
    expect(aqi.bestWindow.startLabel).toBe("14:00");
    expect(aqi.peakWindow.hourLabel).toBe("22:00");
    expect(aqi.ozone).toBe(31.1);

    // Unparseable local timestamp gracefully falls back to current UTC ISO string
    const oddTimeFetch: typeof fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          current: { time: "9999-99-99T99:99", us_aqi: 95, pm2_5: 30, pm10: 50, nitrogen_dioxide: 20 },
        }),
        { status: 200 }
      )
    );
    const oddAqi = await openMeteoAqiProvider.fetchAqi(28.61, 77.2, "Delhi", { fetchFn: oddTimeFetch });
    expect(oddAqi.isFallback).toBe(false);
    expect(Date.parse(oddAqi.timestamp)).not.toBeNaN();
  });

  it("falls back to WAQI backup when Open-Meteo fails and WAQI_TOKEN is set, else mock fallback", async () => {
    vi.stubEnv("WAQI_TOKEN", "demo-token");
    const waqiFetch: typeof fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response("down", { status: 503 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status: "ok",
            data: {
              aqi: 190,
              city: { name: "Delhi" },
              time: { iso: "2026-11-28T04:00:00Z" },
              iaqi: { pm25: { v: 140 }, pm10: { v: 180 }, no2: { v: 55 } },
            },
          }),
          { status: 200 }
        )
      );

    const waqiAqi = await fetchAirQuality(28.61, 77.2, "Delhi", { fetchFn: waqiFetch });
    expect(waqiAqi.source).toBe("waqi");
    expect(waqiAqi.aqiUS).toBe(190);

    // When both Open-Meteo and WAQI fail, falls back to clearly labeled offline snapshot
    const failFetch: typeof fetch = vi.fn().mockRejectedValue(new Error("network down"));
    const fallback = await fetchAirQuality(28.61, 77.2, "Delhi", { fetchFn: failFetch });
    expect(fallback.isFallback).toBe(true);
    expect(fallback.source).toBe("mock-fallback");
    expect(fallback.fallbackReason).toContain("network down");

    // Direct WAQI helper handles error payload, sparse iaqi fields, HTTP errors, and missing token
    expect(
      await fetchWaqiBackup(
        28.61,
        77.2,
        "Delhi",
        vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: "error" }), { status: 200 }))
      )
    ).toBeNull();
    const sparseWaqi = await fetchWaqiBackup(
      28.61,
      77.2,
      "",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ status: "ok", data: { aqi: "-" } }), { status: 200 })
      )
    );
    expect(sparseWaqi?.city).toBe("Selected Location");
    expect(sparseWaqi?.aqiUS).toBe(150);
    expect(
      await fetchWaqiBackup(
        28.61,
        77.2,
        "Delhi",
        vi.fn().mockResolvedValue(new Response("", { status: 500 }))
      )
    ).toBeNull();
    vi.stubEnv("WAQI_TOKEN", "");
    expect(await fetchWaqiBackup(28.61, 77.2, "Delhi")).toBeNull();
  });

  it("handles missing Open-Meteo fields and forceMock cleanly", async () => {
    const forced = await fetchAirQuality(28.61, 77.2, "Delhi", { forceMock: true });
    expect(forced.isFallback).toBe(true);

    const mockDirect = buildMockAqi("", 28.61, 77.2, "unit test");
    expect(mockDirect.city.length).toBeGreaterThan(0);

    const badPayloadFetch: typeof fetch = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ current: {} }), { status: 200 }));
    const res = await fetchAirQuality(28.61, 77.2, "Delhi", { fetchFn: badPayloadFetch });
    expect(res.isFallback).toBe(true);
  });

  it("searches cities and reverse-geocodes coordinates with fallback handling", async () => {
    expect(await searchCities("a")).toEqual([]);

    const searchFetch: typeof fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          results: [{ id: 1, name: "Delhi", admin1: "Delhi", country: "India", latitude: 28.61, longitude: 77.2 }],
        }),
        { status: 200 }
      )
    );
    const cities = await searchCities("Delhi", searchFetch);
    expect(cities).toHaveLength(1);
    expect(cities[0].name).toBe("Delhi");

    const badSearch: typeof fetch = vi.fn().mockResolvedValue(new Response("err", { status: 500 }));
    await expect(searchCities("Delhi", badSearch)).rejects.toThrow("HTTP 500");

    const revOk: typeof fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ address: { city: "New Delhi", state: "Delhi", country: "India" } }),
        { status: 200 }
      )
    );
    const place = await reverseGeocode(28.61, 77.2, revOk);
    expect(place.name).toBe("New Delhi");

    const revTown: typeof fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ address: { town: "Noida" } }), { status: 200 })
    );
    expect((await reverseGeocode(28.53, 77.39, revTown)).name).toBe("Noida");

    const revEmpty: typeof fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ address: {} }), { status: 200 })
    );
    expect((await reverseGeocode(28.53, 77.39, revEmpty)).name).toBe("Current Location");

    const revHttpErr: typeof fetch = vi.fn().mockResolvedValue(new Response("err", { status: 500 }));
    expect((await reverseGeocode(28.61, 77.2, revHttpErr)).name).toContain("28.61");

    const revFail: typeof fetch = vi.fn().mockRejectedValue(new Error("timeout"));
    const coordPlace = await reverseGeocode(28.61, 77.2, revFail);
    expect(coordPlace.name).toContain("28.61");

    // searchCities handles missing results & missing item id/country
    const sparseSearch: typeof fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ results: [{ name: "TestCity", latitude: 10, longitude: 20 }] }),
        { status: 200 }
      )
    );
    const sparse = await searchCities("TestCity", sparseSearch);
    expect(sparse[0].id).toBe("10,20");
    expect(sparse[0].country).toBe("");
  });
});
