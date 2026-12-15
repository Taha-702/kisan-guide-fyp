import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const productId = request.nextUrl.searchParams.get("productId");
  if (!productId) {
    return NextResponse.json({ error: "productId is required" }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("reviews")
      .select("id,product_id,user_id,author_name,rating,body,created_at")
      .eq("product_id", productId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return NextResponse.json({ reviews: data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load reviews";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Sign in to submit a review" }, { status: 401 });
    }

    const body = await request.json();
    const productId = typeof body.productId === "string" ? body.productId.trim() : "";
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const rating = Number(body.rating);

    if (!productId || text.length < 3 || text.length > 2000 || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: "Provide a product, a 1–5 star rating, and a 3–2000 character review" }, { status: 400 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle();

    const authorName = profile?.full_name || user.user_metadata.full_name || user.email || "Farmer";
    const { data, error } = await supabase
      .from("reviews")
      .upsert(
        { product_id: productId, user_id: user.id, author_name: authorName, rating, body: text },
        { onConflict: "product_id,user_id" }
      )
      .select("id,product_id,user_id,author_name,rating,body,created_at")
      .single();

    if (error) {
      if (error.code === "23503") {
        return NextResponse.json({ error: "Product not found" }, { status: 404 });
      }
      throw error;
    }

    return NextResponse.json({ review: data }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to submit review";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
