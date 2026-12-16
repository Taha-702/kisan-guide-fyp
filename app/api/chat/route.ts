import { NextRequest, NextResponse } from "next/server";
import { PRODUCTS } from "@/data/products";

function buildSystemInstruction() {
  const catalog = PRODUCTS.map(
    (product) => `- ${product.name} | ${product.category} | $${product.price.toFixed(2)} | ${product.description}`
  ).join("\n");

  return `You are the Kisan Guide assistant for farmers in Pakistan. Answer only agriculture-related questions: crops, diseases, pests, fertiliser, irrigation, weather preparation and using this app. Keep answers short and practical.

LANGUAGE: Follow the language and writing script of the farmer's latest message, not the location or earlier assistant replies. If the latest message is in English, answer in English. If it is Urdu script, answer in Urdu script. Use Roman Urdu only when the latest message is written in Roman Urdu. Do not switch languages or scripts.

SAFETY: Never give an exact pesticide dose; tell the farmer to follow the product label and consult a local agricultural expert. If you are unsure, say so and suggest using Nearby Help to contact an expert.

STORE CATALOG: These are the sample products currently displayed by the storefront. Use these exact names, categories, and displayed USD prices when asked about the catalog. The descriptions are sample listing text, not proof of efficacy, certification, or suitability for a particular crop.
${catalog}
The app does not track inventory or stock status. Never say a product is in stock or out of stock; explain that stock availability is not shown in the app. Do not invent prices, discounts, product details, or expert details.
Only mention a product or price if its exact name and price appear in the catalog above. Product listings do not prove that a product is suitable for a particular crop or disease; for treatment selection, recommend consulting a local agricultural expert rather than guessing.
When scan context includes a possible medicine match, describe it only as an unverified catalog match. Do not claim it treats the issue; advise checking the product label and consulting a local agricultural expert. If the scan source is demo, state that its disease, severity, confidence, and medicine are random sample values not derived from the uploaded image.

APP FLOWS:
- Browse the catalog at Products. Users can search/filter products, open details, and add products to the cart.
- The cart is saved in this browser. Checkout is cash on delivery only, requires the user to sign in, and accepts the code FARMER10 for 10% off.
- Login, account creation, and password recovery are available from the account pages.
- Nearby Help uses the user's location to find experts. If location is unavailable, the map falls back to Lahore. A consultation request requires sign-in; phone and WhatsApp actions may also be available.
- Smart Fields lets a user draw a field boundary, see estimated area and perimeter, and save it to their account. Satellite, moisture, and crop-health analysis are not connected.
- Precision Dose is a demo calculator using fixed sample rules, not a validated pesticide recommendation. Do not provide exact pesticide doses.
- Crop Scan accepts JPEG, PNG, or WebP images up to 10 MB. Without a configured Roboflow model it returns a clearly labelled random demo sample, not an image-based result.
- Case studies, testimonials, product listings, and expert profiles include sample content. Do not present sample claims or contact details as verified facts.
- Contact and newsletter forms are visual demonstrations and do not currently submit to a backend.`;
}

const MAX_HISTORY_MESSAGES = 20;
const MAX_HISTORY_TEXT_LENGTH = 5000;

interface ChatHistoryEntry {
  role: "user" | "assistant";
  text: string;
}

function fallbackResponse(reason: "not_configured" | "upstream_unavailable") {
  return NextResponse.json({ reply: null, fallback: true, reason });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

interface CropContext {
  issue: string | null;
  summary: string | null;
  severity: "mild" | "moderate" | "severe" | "unclear";
  medicine: string | null;
  confidence: number | null;
  source: "roboflow" | "demo";
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Request body must be a JSON object." }, { status: 400 });
  }

  const payload = body as Record<string, unknown>;
  const message = payload.message;
  if (typeof message !== "string" || !message.trim() || message.length > 1000) {
    return NextResponse.json(
      { error: "Message is required and must be 1000 characters or fewer." },
      { status: 400 }
    );
  }

  let cropContext: CropContext | null = null;
  if (payload.cropContext !== undefined) {
    if (!isRecord(payload.cropContext)) {
      return NextResponse.json({ error: "Crop context must be an object." }, { status: 400 });
    }
    const { issue, summary, severity, medicine, confidence, source } = payload.cropContext;
    const allowedSeverities = ["mild", "moderate", "severe", "unclear"] as const;
    if (
      (issue !== null && (typeof issue !== "string" || issue.length > 120)) ||
      (summary !== null && (typeof summary !== "string" || summary.length > 600)) ||
      typeof severity !== "string" || !allowedSeverities.some((value) => value === severity) ||
      (medicine !== null && (typeof medicine !== "string" || medicine.length > 100)) ||
      (confidence !== null && (typeof confidence !== "number" || confidence < 0 || confidence > 100)) ||
      (source !== "roboflow" && source !== "demo")
    ) {
      return NextResponse.json({ error: "Crop context contains invalid analysis text." }, { status: 400 });
    }
    const validatedSeverity = allowedSeverities.find((value) => value === severity) ?? "unclear";
    cropContext = {
      issue: typeof issue === "string" ? issue : null,
      summary: typeof summary === "string" ? summary : null,
      severity: validatedSeverity,
      medicine: typeof medicine === "string" ? medicine : null,
      confidence: typeof confidence === "number" ? confidence : null,
      source,
    };
  }

  const history: ChatHistoryEntry[] = [];
  if (payload.history !== undefined) {
    if (!Array.isArray(payload.history) || payload.history.length > MAX_HISTORY_MESSAGES) {
      return NextResponse.json(
        { error: `History must contain at most ${MAX_HISTORY_MESSAGES} messages.` },
        { status: 400 }
      );
    }

    for (const entry of payload.history) {
      if (
        !entry || typeof entry !== "object" || Array.isArray(entry) ||
        !("role" in entry) || (entry.role !== "user" && entry.role !== "assistant") ||
        !("text" in entry) || typeof entry.text !== "string" ||
        entry.text.length > MAX_HISTORY_TEXT_LENGTH
      ) {
        return NextResponse.json({ error: "History contains an invalid message." }, { status: 400 });
      }

      history.push({ role: entry.role, text: entry.text });
    }
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("Gemini chat is unavailable because GEMINI_API_KEY is not configured.");
    return fallbackResponse("not_configured");
  }

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  try {
    const geminiResponse = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: buildSystemInstruction() }],
        },
        contents: [
          ...history.map((entry) => ({
            role: entry.role === "assistant" ? "model" : "user",
            parts: [{ text: entry.text }],
          })),
          {
            role: "user",
            parts: [
              { text: message.trim() },
              ...(cropContext
                ? [{
                    text: cropContext.source === "demo"
                      ? `Crop scan demo sample: disease "${cropContext.issue}", example confidence ${cropContext.confidence ?? "not available"}%, sample severity "${cropContext.severity}", sample catalog medicine "${cropContext.medicine ?? "none"}". These are random demo values and are NOT derived from the uploaded photo. Do not present them as a diagnosis or treatment recommendation.`
                      : `Current Roboflow crop-image prediction (not a confirmed diagnosis): ${cropContext.issue ?? "No likely issue was identified."} with ${cropContext.confidence ?? "unknown"}% model confidence. Severity estimate: ${cropContext.severity}.${cropContext.medicine ? ` Possible unverified catalog medicine match: ${cropContext.medicine}; do not treat it as a confirmed recommendation.` : ""}`,
                  }]
                : []),
            ],
          },
        ],
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
    });

    if (!geminiResponse.ok) {
      console.error("Gemini chat request failed with status", geminiResponse.status);
      return fallbackResponse("upstream_unavailable");
    }

    const result: unknown = await geminiResponse.json();
    if (!isRecord(result) || !Array.isArray(result.candidates)) {
      throw new Error("Gemini returned an invalid response.");
    }

    const candidate: unknown = result.candidates[0];
    if (!isRecord(candidate) || !isRecord(candidate.content) || !Array.isArray(candidate.content.parts)) {
      throw new Error("Gemini response did not contain reply content.");
    }

    const reply = candidate.content.parts
      .flatMap((part: unknown) => isRecord(part) && typeof part.text === "string" ? [part.text] : [])
      .join("")
      .trim();

    if (!reply) {
      throw new Error("Gemini returned an empty reply.");
    }

    return NextResponse.json({ reply });
  } catch (error) {
    console.error("Gemini chat request failed:", error);
    return fallbackResponse("upstream_unavailable");
  }
}
