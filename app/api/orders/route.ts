import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Sign in to view your orders" }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("orders")
      .select("id,status,payment_method,payment_status,subtotal,discount,total,customer_name,phone,delivery_address,created_at,order_items(id,product_id,product_name,unit_price,quantity,line_total)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return NextResponse.json({ orders: data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load orders";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Sign in before placing an order" }, { status: 401 });
    }

    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid order details" }, { status: 400 });
    }
    const payload = body as Record<string, unknown>;
    const customerName = typeof payload.customerName === "string" ? payload.customerName.trim() : "";
    const phone = typeof payload.phone === "string" ? payload.phone.trim() : "";
    const address = typeof payload.deliveryAddress === "string" ? payload.deliveryAddress.trim() : "";
    const discountCode = typeof payload.discountCode === "string" ? payload.discountCode.trim() : null;
    const items = Array.isArray(payload.items)
      ? payload.items.map((item: unknown) => ({
          product_id: item && typeof item === "object" && "id" in item && typeof item.id === "string" ? item.id : "",
          quantity: item && typeof item === "object" && "quantity" in item ? Number(item.quantity) : 0,
        }))
      : [];

    if (
      customerName.length < 2 || customerName.length > 120 ||
      phone.length < 5 || phone.length > 40 ||
      address.length < 8 || address.length > 1000 ||
      items.length === 0 || items.length > 50
    ) {
      return NextResponse.json({ error: "Enter valid customer, delivery, and order details" }, { status: 400 });
    }

    const { data: orderId, error } = await supabase.rpc("place_cod_order", {
      p_items: items,
      p_customer_name: customerName,
      p_phone: phone,
      p_delivery_address: address,
      p_discount_code: discountCode,
    });

    if (error) {
      const status = error.message.includes("Authentication required") ? 401
        : error.message.includes("Invalid discount code") ? 400
          : error.message.includes("unavailable") ? 409 : 400;
      return NextResponse.json({ error: error.message }, { status });
    }

    return NextResponse.json({ orderId, status: "pending", paymentMethod: "cash_on_delivery" }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to place order";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
