import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const EARTH_RADIUS_KM = 6371;

function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const toRadians = (degrees: number) => degrees * Math.PI / 180;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function GET(request: NextRequest) {
  const latitude = request.nextUrl.searchParams.get("lat");
  const longitude = request.nextUrl.searchParams.get("lng");
  const hasCoordinates = latitude !== null || longitude !== null;
  const lat = latitude === null ? null : Number(latitude);
  const lng = longitude === null ? null : Number(longitude);

  if (
    hasCoordinates &&
    (latitude?.trim() === "" || longitude?.trim() === "" ||
      lat === null || lng === null || !Number.isFinite(lat) || lat < -90 || lat > 90 ||
      !Number.isFinite(lng) || lng < -180 || lng > 180)
  ) {
    return NextResponse.json({ error: "Provide valid latitude and longitude coordinates" }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("experts")
      .select("id,name,lat,lng,phone,whatsapp,role,experience,image,rating,reviews_count,is_verified,availability,specializations")
      .eq("active", true);

    if (error) throw error;

    const experts = data.map((expert) => ({
      id: expert.id,
      name: expert.name,
      lat: expert.lat,
      lng: expert.lng,
      phone: expert.phone,
      whatsapp: expert.whatsapp,
      role: expert.role,
      experience: expert.experience,
      image: expert.image,
      rating: Number(expert.rating),
      reviewsCount: expert.reviews_count,
      isVerified: expert.is_verified,
      availability: expert.availability,
      specializations: expert.specializations,
      ...(lat !== null && lng !== null
        ? { distance: distanceKm(lat, lng, expert.lat, expert.lng) }
        : {}),
    }));

    experts.sort((a, b) => {
      if (a.distance !== undefined && b.distance !== undefined && a.distance !== b.distance) {
        return a.distance - b.distance;
      }
      if (a.availability === "Available Now" && b.availability !== "Available Now") return -1;
      if (b.availability === "Available Now" && a.availability !== "Available Now") return 1;
      return 0;
    });

    return NextResponse.json({ experts });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load nearby experts";
    console.error("Nearby experts request failed:", message);
    return NextResponse.json({ error: "Unable to load nearby experts. Check the Supabase schema and table permissions." }, { status: 503 });
  }
}
