import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/shared";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { status: "not_configured", database: "not_configured" },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.from("products").select("id", { head: true }).limit(1);

  if (error) {
    return NextResponse.json(
      { status: "error", database: "unavailable", message: error.message },
      { status: 503 }
    );
  }

  return NextResponse.json({ status: "ok", database: "connected" });
}
