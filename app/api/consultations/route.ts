import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Sign in to view consultation requests" }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("consultation_requests")
      .select("id,expert_id,message,status,created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return NextResponse.json({ requests: data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load consultation requests";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Sign in to request a consultation" }, { status: 401 });
    }

    const body = await request.json();
    const expertId = typeof body.expertId === "string" ? body.expertId.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!expertId || expertId.length > 120 || message.length < 3 || message.length > 2000) {
      return NextResponse.json({ error: "Provide a valid expert and message" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("consultation_requests")
      .insert({ user_id: user.id, expert_id: expertId, message })
      .select("id,expert_id,message,status,created_at")
      .single();

    if (error) throw error;
    return NextResponse.json({ request: data }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to submit consultation request";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
