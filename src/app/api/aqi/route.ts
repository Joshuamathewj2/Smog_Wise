/**
 * GET /api/aqi — Live Open-Meteo hyperlocal air quality with rate limiting and coordinate validation.
 */

import { NextResponse } from "next/server";
import { API_RATE_LIMITS } from "@/constants/security";
import { fetchAirQuality } from "@/lib/aqi";
import { AqiQuerySchema, validateWithSchema, withApiGuards } from "@/lib/security";

export const GET = withApiGuards(
  {
    allowedMethods: ["GET"],
    rateLimit: API_RATE_LIMITS.aqi,
  },
  async ({ req }) => {
    const { searchParams } = new URL(req.url);
    const parsed = validateWithSchema(
      AqiQuerySchema,
      {
        lat: searchParams.get("lat") ?? "",
        lon: searchParams.get("lon") ?? "",
        city: searchParams.get("city") ?? undefined,
        mock: searchParams.get("mock") ?? undefined,
      },
      "Valid 'lat' (-90..90) and 'lon' (-180..180) query parameters are required."
    );

    if (!parsed.ok) {
      return NextResponse.json(
        { error: parsed.error, details: parsed.details },
        { status: 400 }
      );
    }

    const { lat, lon, city, mock } = parsed.data;
    const aqi = await fetchAirQuality(lat, lon, city, { forceMock: mock });
    return NextResponse.json(aqi);
  }
);
