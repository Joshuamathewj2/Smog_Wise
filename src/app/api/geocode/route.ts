/**
 * GET /api/geocode — Global city search and GPS reverse geocoding with rate limiting & validation.
 */

import { NextResponse } from "next/server";
import { API_RATE_LIMITS } from "@/constants/security";
import { reverseGeocode, searchCities } from "@/lib/aqi";
import { GeocodeQuerySchema, validateWithSchema, withApiGuards } from "@/lib/security";

export const GET = withApiGuards(
  {
    allowedMethods: ["GET"],
    rateLimit: API_RATE_LIMITS.geocode,
  },
  async ({ req }) => {
    const { searchParams } = new URL(req.url);
    const latStr = searchParams.get("lat");
    const lonStr = searchParams.get("lon");
    const q = searchParams.get("q");

    const candidate =
      latStr !== null || lonStr !== null
        ? { mode: "reverse" as const, lat: latStr ?? "", lon: lonStr ?? "" }
        : { mode: "search" as const, q: q ?? "" };

    const parsed = validateWithSchema(
      GeocodeQuerySchema,
      candidate,
      "Provide either valid 'lat'/'lon' coordinates or a query 'q' of at least 2 characters."
    );

    if (!parsed.ok) {
      return NextResponse.json(
        { error: parsed.error, details: parsed.details, results: [] },
        { status: 400 }
      );
    }

    if (parsed.data.mode === "reverse") {
      const place = await reverseGeocode(parsed.data.lat, parsed.data.lon);
      return NextResponse.json({ results: [place] });
    }

    try {
      const results = await searchCities(parsed.data.q);
      return NextResponse.json({ results });
    } catch {
      return NextResponse.json(
        { error: "Geocoding service temporarily unavailable.", results: [] },
        { status: 502 }
      );
    }
  }
);
