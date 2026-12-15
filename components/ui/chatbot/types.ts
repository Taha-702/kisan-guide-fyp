export type ChatbotMode = "chat" | "scan";

export interface ScanContext {
  id: string;
  issue: string | null;
  confidence: number;
  predictions: { class: string; confidence: number }[];
}
