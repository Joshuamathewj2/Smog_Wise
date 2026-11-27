import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET as getAqi } from "@/app/api/aqi/route";
import { GET as getGeocode } from "@/app/api/geocode/route";
import { POST as postPlan } from "@/app/api/plan/route";
import { POST as postChat } from "@/app/api/chat/route";
import { GET as getHealth } from "@/app/api/health/route";

describe("API Route Contracts & Edge Cases", () => {
  it("GET /api/health returns ok status", async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe("ok");
    expect(json.app).toBe("SmogWise");
  });

  it("GET /api/geocode rejects empty or 1-char city query with 400", async () => {
    const req = new NextRequest("http://localhost:3000/api/geocode?q=");
    const res = await getGeocode(req);
    expect(res.status).toBe(400);
  });

  it("GET /api/aqi rejects invalid coordinates with 400", async () => {
    const req = new NextRequest("http://localhost:3000/api/aqi?lat=999&lon=77");
    const res = await getAqi(req);
    expect(res.status).toBe(400);
  });

  it("GET /api/aqi?mock=1 returns clearly labeled offline fallback snapshot", async () => {
    const req = new NextRequest("http://localhost:3000/api/aqi?lat=28.61&lon=77.20&city=Delhi&mock=1");
    const res = await getAqi(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.isFallback).toBe(true);
    expect(json.source).toBe("mock-fallback");
    expect(json.timestamp).toBeTruthy();
  });

  it("POST /api/plan rejects invalid body with 400 and serves labeled fallback when forced", async () => {
    const badReq = new NextRequest("http://localhost:3000/api/plan", {
      method: "POST",
      body: JSON.stringify({ profile: { city: "" } }),
      headers: { "content-type": "application/json" },
    });
    const badRes = await postPlan(badReq);
    expect(badRes.status).toBe(400);

    const aqiRes = await getAqi(
      new NextRequest("http://localhost:3000/api/aqi?lat=28.6139&lon=77.209&city=Delhi&mock=1")
    );
    const aqi = await aqiRes.json();

    const okReq = new NextRequest("http://localhost:3000/api/plan", {
      method: "POST",
      body: JSON.stringify({
        profile: {
          city: "Delhi",
          lat: 28.6139,
          lon: 77.209,
          household: { adults: 2, kids: 1, kidAges: "6", elderly: false, respiratory: false },
          commute: { mode: "car", oneWayKm: 12 },
          home: { type: "apartment", windows: "drafty", purifier: false },
          budget: "medium",
        },
        aqi,
        forceFallback: true,
      }),
      headers: { "content-type": "application/json" },
    });
    const okRes = await postPlan(okReq);
    expect(okRes.status).toBe(200);
    const data = await okRes.json();
    expect(data.plan.sections).toHaveLength(3);
    expect(data.plan.isFallbackPlan).toBe(true);
    expect(data.plan.disclaimer).toContain("not medical advice");
  });

  it("POST /api/chat validates empty questions with 400", async () => {
    const badReq = new NextRequest("http://localhost:3000/api/chat", {
      method: "POST",
      body: JSON.stringify({ question: "" }),
      headers: { "content-type": "application/json" },
    });
    const badRes = await postChat(badReq);
    expect(badRes.status).toBe(400);
  });
});
