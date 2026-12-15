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

APP FLOWS:
- Browse the catalog at Products. Users can search/filter products, open details, and add products to the cart.
- The cart is saved in this browser. Checkout is cash on delivery only, requires the user to sign in, and accepts the code FARMER10 for 10% off.
- Login, account creation, and password recovery are available from the account pages.
- Nearby Help uses the user's location to find experts. If location is unavailable, the map falls back to Lahore. A consultation request requires sign-in; phone and WhatsApp actions may also be available.
- Smart Fields lets a user draw a field boundary, see estimated area and perimeter, and save it to their account. Satellite, moisture, and crop-health analysis are not connected.
- Precision Dose is a demo calculator using fixed sample rules, not a validated pesticide recommendation. Do not provide exact pesticide doses.
- Crop Scan accepts JPEG, PNG, or WebP images up to 10 MB and may return a configured image model's prediction. A prediction is not a confirmed diagnosis or treatment recommendation.
- Case studies, testimonials, product listings, and expert profiles include sample content. Do not present sample claims or contact details as verified facts.
- Contact and newsletter forms are visual demonstrations and do not currently submit to a backend.`;
}

const MAX_HISTORY_MESSAGES = 20;
const MAX_HISTORY_TEXT_LENGTH = 5000;

interface ChatHistoryEntry {
  role: "user" | "assistant";
  text: string;
}

function fallbackResponse() {
  return NextResponse.json({ reply: null, fallback: true });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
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
    return fallbackResponse();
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
          { role: "user", parts: [{ text: message.trim() }] },
        ],
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
    });

    if (!geminiResponse.ok) {
      console.error("Gemini chat request failed with status", geminiResponse.status);
      return fallbackResponse();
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
    return fallbackResponse();
  }
}
