import { NextRequest, NextResponse } from "next/server";
import { reverseGeocode, searchCities } from "@/lib/aqi";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q");
  const latStr = searchParams.get("lat");
  const lonStr = searchParams.get("lon");

  if (latStr && lonStr) {
    const lat = Number(latStr);
    const lon = Number(lonStr);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return NextResponse.json({ error: "Invalid latitude or longitude" }, { status: 400 });
    }
    const place = await reverseGeocode(lat, lon);
    return NextResponse.json({ results: [place] });
  }

  if (!q || q.trim().length < 2) {
    return NextResponse.json(
      { error: "Query parameter 'q' must be at least 2 characters", results: [] },
      { status: 400 }
    );
  }

  try {
    const results = await searchCities(q);
    return NextResponse.json({ results });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Geocoding service failed";
    return NextResponse.json({ error: message, results: [] }, { status: 502 });
  }
}
