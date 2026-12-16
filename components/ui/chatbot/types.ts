export type ChatbotMode = "chat" | "scan";

export interface ScanContext {
  id: string;
  issue: string | null;
  confidence: number | null;
  predictions: { class: string; confidence: number }[];
  severity: "mild" | "moderate" | "severe" | "unclear";
  medicine: string | null;
  source?: "roboflow" | "demo";
  summary?: string | null;
  imagePreview?: string;
}
