import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Sign in to view saved fields" }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("fields")
      .select("id,name,boundary,area_acres,perimeter_meters,analysis,created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return NextResponse.json({ fields: data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load fields";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Sign in to save a field" }, { status: 401 });
    }

    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const boundary = body.boundary;
    const area = Number(body.area);
    const perimeter = Number(body.perimeter);
    const analysis = body.analysis;

    if (
      name.length < 2 || name.length > 120 ||
      !Array.isArray(boundary) || boundary.length < 3 || boundary.length > 1000 ||
      !boundary.every((point) =>
        point && Number.isFinite(point.lat) && point.lat >= -90 && point.lat <= 90 &&
        Number.isFinite(point.lng) && point.lng >= -180 && point.lng <= 180
      ) ||
      !Number.isFinite(area) || area < 0 ||
      !Number.isFinite(perimeter) || perimeter < 0
    ) {
      return NextResponse.json({ error: "Invalid field name, boundary, area, or perimeter" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("fields")
      .insert({
        user_id: user.id,
        name,
        boundary,
        area_acres: area,
        perimeter_meters: perimeter,
        analysis: analysis ?? null,
      })
      .select("id,name,boundary,area_acres,perimeter_meters,analysis,created_at")
      .single();

    if (error) throw error;
    return NextResponse.json({ field: data }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to save field";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
