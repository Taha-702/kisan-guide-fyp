import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/shared";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

interface RoboflowPrediction {
  class: string;
  confidence: number;
  [key: string]: unknown;
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.ROBOFLOW_API_KEY;
  const modelUrl = process.env.ROBOFLOW_MODEL_URL;
  if (!apiKey || !modelUrl) {
    return NextResponse.json(
      { error: "Crop diagnosis is not configured. Set ROBOFLOW_API_KEY and ROBOFLOW_MODEL_URL in .env.local." },
      { status: 503 }
    );
  }

  let endpoint: URL;
  try {
    endpoint = new URL(modelUrl);
  } catch {
    return NextResponse.json({ error: "ROBOFLOW_MODEL_URL must be a valid HTTPS URL." }, { status: 500 });
  }

  if (endpoint.protocol !== "https:" || endpoint.hostname !== "serverless.roboflow.com") {
    return NextResponse.json({ error: "ROBOFLOW_MODEL_URL must target serverless.roboflow.com over HTTPS." }, { status: 500 });
  }

  try {
    const formData = await request.formData();
    const image = formData.get("image");
    if (!(image instanceof File)) {
      return NextResponse.json({ error: "Upload an image file using the image field." }, { status: 400 });
    }
    if (!allowedTypes.has(image.type)) {
      return NextResponse.json({ error: "Use a JPEG, PNG, or WebP image." }, { status: 415 });
    }
    if (image.size < 1 || image.size > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: "Image must be between 1 byte and 10 MB." }, { status: 413 });
    }

    const base64Image = Buffer.from(await image.arrayBuffer()).toString("base64");
    endpoint.searchParams.set("api_key", apiKey);

    const modelResponse = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: base64Image,
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
    });

    if (!modelResponse.ok) {
      console.error("Roboflow request failed with status", modelResponse.status);
      return NextResponse.json(
        { error: "The crop-diagnosis service rejected the request. Verify the model URL, key, and model access." },
        { status: modelResponse.status === 401 || modelResponse.status === 403 ? 502 : 503 }
      );
    }

    const result = await modelResponse.json() as { predictions?: RoboflowPrediction[] };
    const predictions = Array.isArray(result.predictions)
      ? result.predictions.filter((prediction) =>
          typeof prediction.class === "string" &&
          Number.isFinite(prediction.confidence) &&
          prediction.confidence >= 0 &&
          prediction.confidence <= 1
        )
      : [];
    const topPrediction = [...predictions].sort((a, b) => b.confidence - a.confidence)[0];
    if (!topPrediction) {
      return NextResponse.json({ issue: null, confidence: 0, predictions: [] });
    }

    if (isSupabaseConfigured()) {
      try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError) {
          console.error("Could not verify user for diagnosis history:", authError.message);
        } else if (user) {
          const { error } = await supabase.from("diagnoses").insert({
            user_id: user.id,
            model_name: endpoint.pathname,
            predictions,
          });
          if (error) console.error("Could not save diagnosis record:", error.message);
        }
      } catch (error) {
        console.error("Could not access diagnosis history:", error);
      }
    }

    return NextResponse.json({
      issue: topPrediction.class,
      confidence: Math.round(topPrediction.confidence * 100),
      predictions,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to analyze image";
    console.error("Crop diagnosis request failed:", message);
    return NextResponse.json({ error: "Unable to analyze this image. Please try again." }, { status: 502 });
  }
}
