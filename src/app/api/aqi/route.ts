import { NextRequest, NextResponse } from "next/server";
import { fetchAirQuality } from "@/lib/aqi";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const latStr = searchParams.get("lat");
  const lonStr = searchParams.get("lon");
  const city = searchParams.get("city") || "Selected Location";
  const forceMock = searchParams.get("mock") === "1";

  const lat = Number(latStr);
  const lon = Number(lonStr);

  if (
    !latStr ||
    !lonStr ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return NextResponse.json(
      { error: "Valid 'lat' (-90..90) and 'lon' (-180..180) query parameters are required." },
      { status: 400 }
    );
  }

  const aqi = await fetchAirQuality(lat, lon, city, { forceMock });
  return NextResponse.json(aqi);
}
