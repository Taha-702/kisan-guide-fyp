import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const query = request.nextUrl.searchParams.get("q")?.trim();
    const category = request.nextUrl.searchParams.get("category")?.trim();

    let productsQuery = supabase
      .from("products")
      .select("id,name,price,rating,image,category,description")
      .eq("active", true)
      .order("name");

    if (category && category !== "All") {
      productsQuery = productsQuery.eq("category", category);
    }

    if (query) {
      const safeQuery = query.replace(/[,%()]/g, " ").trim();
      if (safeQuery) productsQuery = productsQuery.ilike("name", `%${safeQuery}%`);
    }

    const { data, error } = await productsQuery;
    if (error) throw error;

    return NextResponse.json({ products: data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load products";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
