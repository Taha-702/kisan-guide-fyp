import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/shared";
import { PRODUCTS } from "@/data/products";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

interface RoboflowPrediction {
  class: string;
  confidence: number;
  [key: string]: unknown;
}

type Severity = "mild" | "moderate" | "severe" | "unclear";

interface DemoSample {
  issue: string | null;
  severity: Severity;
  medicine: string | null;
}

function getPredictions(result: unknown): RoboflowPrediction[] {
  if (!result || typeof result !== "object" || !("predictions" in result) || !Array.isArray(result.predictions)) {
    return [];
  }
  return result.predictions.filter((prediction): prediction is RoboflowPrediction =>
    Boolean(prediction) &&
    typeof prediction === "object" &&
    "class" in prediction &&
    typeof prediction.class === "string" &&
    "confidence" in prediction &&
    typeof prediction.confidence === "number" &&
    Number.isFinite(prediction.confidence) &&
    prediction.confidence >= 0 &&
    prediction.confidence <= 1
  );
}

async function saveDiagnosis(modelName: string, predictions: RoboflowPrediction[]) {
  if (!isSupabaseConfigured()) return;

  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) {
      console.error("Could not verify user for diagnosis history:", authError.message);
    } else if (user) {
      const { error } = await supabase.from("diagnoses").insert({
        user_id: user.id,
        model_name: modelName,
        predictions,
      });
      if (error) console.error("Could not save diagnosis record:", error.message);
    }
  } catch (error) {
    console.error("Could not access diagnosis history:", error);
  }
}

function getMedicineMatch(issue: string | null) {
  if (!issue) return null;
  const normalizedIssue = issue.toLowerCase();
  const productName = /aphid|mite|insect|pest/.test(normalizedIssue)
    ? "MiteGuard Supreme"
    : /fung|mildew|blight|leaf spot|rot/.test(normalizedIssue)
      ? "CropGuard Max"
      : null;
  return productName ? PRODUCTS.find((product) => product.name === productName)?.name ?? null : null;
}

function getDemoSample() {
  const samples: DemoSample[] = [
    { issue: "Aphid infestation", severity: "moderate", medicine: "MiteGuard Supreme" },
    { issue: "Fungal leaf spot", severity: "mild", medicine: "CropGuard Max" },
    { issue: "Powdery mildew", severity: "severe", medicine: "CropGuard Max" },
  ];
  const sample = samples[Math.floor(Math.random() * samples.length)];

  return {
    source: "demo",
    issue: sample.issue,
    confidence: Math.floor(Math.random() * 26) + 70,
    severity: sample.severity,
    medicine: sample.medicine,
    predictions: [],
  };
}

export async function POST(request: NextRequest) {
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

    const apiKey = process.env.ROBOFLOW_API_KEY;
    const modelUrl = process.env.ROBOFLOW_MODEL_URL;
    let roboflowPredictions: RoboflowPrediction[] | null = null;
    let roboflowIssue: string | null = null;
    if (apiKey && modelUrl) {
      try {
        const endpoint = new URL(modelUrl);
        if (endpoint.protocol !== "https:" || endpoint.hostname !== "serverless.roboflow.com") {
          console.error("ROBOFLOW_MODEL_URL must target serverless.roboflow.com over HTTPS.");
        } else {
          const base64Image = Buffer.from(await image.arrayBuffer()).toString("base64");
          endpoint.searchParams.set("api_key", apiKey);
          const modelResponse = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: base64Image,
            cache: "no-store",
            signal: AbortSignal.timeout(30_000),
          });

          if (modelResponse.ok) {
            const result: unknown = await modelResponse.json();
            roboflowPredictions = getPredictions(result);
            const topPrediction = [...roboflowPredictions].sort((a, b) => b.confidence - a.confidence)[0];
            roboflowIssue = topPrediction?.class ?? null;
            await saveDiagnosis(endpoint.pathname, roboflowPredictions);
          } else {
            console.error("Roboflow request failed with status", modelResponse.status);
          }
        }
      } catch (error) {
        console.error("Roboflow crop-image analysis failed; using a labelled demo result:", error);
      }
    }

    if (roboflowPredictions) {
      const topPrediction = [...roboflowPredictions].sort((a, b) => b.confidence - a.confidence)[0];
      return NextResponse.json({
        source: "roboflow",
        issue: roboflowIssue,
        confidence: topPrediction ? Math.round(topPrediction.confidence * 100) : 0,
        predictions: roboflowPredictions,
        summary: null,
        severity: "unclear",
        medicine: getMedicineMatch(roboflowIssue),
      });
    }

    return NextResponse.json(getDemoSample());
  } catch (error) {
    console.error("Crop diagnosis request failed:", error);
    return NextResponse.json({ error: "Unable to analyze this image. Please try again." }, { status: 502 });
  }
}
