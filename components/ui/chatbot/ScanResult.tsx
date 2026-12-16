import { motion } from "framer-motion";
import { AlertTriangle, RefreshCcw, MessageSquare } from "lucide-react";
import { ScanContext } from "./types";

interface Props {
  context: ScanContext;
  onReset: () => void;
  onAskAI: () => void;
}

export function ScanResult({ context, onReset, onAskAI }: Props) {
  const severityLabel = {
    mild: "Mild visible impact",
    moderate: "Moderate visible impact",
    severe: "Severe visible impact",
    unclear: "Unable to estimate",
  }[context.severity];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex h-full min-h-0 flex-col overflow-hidden rounded-b-3xl bg-[#f8faf8]"
    >
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
        <div className="bg-white rounded-2xl p-4 border border-zinc-100 shadow-sm">
          <h3 className="text-zinc-500 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 mb-3">
            <AlertTriangle className="w-3.5 h-3.5" />
            {context.source === "demo" ? "Sample demo result" : "Image model result"}
          </h3>
          {context.imagePreview && (
            <div
              role="img"
              aria-label="Uploaded crop image"
              className="mb-3 h-32 rounded-xl bg-cover bg-center"
              style={{ backgroundImage: `url("${context.imagePreview}")` }}
            />
          )}
          {context.source === "demo" && (
            <p className="mb-2 inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-amber-900">
              Demo sample · not based on photo
            </p>
          )}
          <p className="text-lg font-extrabold text-zinc-900">
            {context.issue || "No likely match returned"}
          </p>
          {context.confidence !== null && context.issue && (
            <div className="mt-3 flex items-center gap-2">
              <div className="h-1.5 flex-1 bg-zinc-100 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${context.confidence}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="h-full bg-[#4CAF50] rounded-full"
                />
              </div>
              <span className="text-[10px] font-bold text-zinc-400">{context.confidence}% confidence score</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-zinc-100 bg-white p-4 shadow-sm">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              {context.source === "demo" ? "Sample severity" : "Severity estimate"}
            </h4>
            <p className="mt-2 text-sm font-bold text-zinc-900">
              {context.source === "demo" ? severityLabel.replace(" visible impact", "") : severityLabel}
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-zinc-500">
              {context.source === "demo" ? "Example only" : "Visual estimate only"}
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-100 bg-white p-4 shadow-sm">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              {context.source === "demo" ? "Sample medicine" : "Medicine / catalog match"}
            </h4>
            <p className="mt-2 text-sm font-bold text-zinc-900">
              {context.medicine || "No catalog match identified"}
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-zinc-500">
              {context.source === "demo"
                ? "Example only—not a treatment recommendation."
                : "Confirm suitability with an expert and follow the product label."}
            </p>
          </div>
        </div>

        <p className="rounded-2xl bg-amber-50 border border-amber-100 p-4 text-xs leading-relaxed text-amber-900">
          {context.source === "demo"
            ? "Demo only: disease, confidence, severity, and medicine are sample values and are not derived from this image. Do not use them to choose a treatment."
            : "This automated image-model prediction is not a confirmed diagnosis or treatment recommendation. Verify it with a qualified agricultural expert before applying any treatment."}
        </p>
      </div>

      <div className="relative z-10 flex shrink-0 gap-2 border-t border-zinc-100 bg-white p-4">
        <button
          onClick={onReset}
          className="flex-1 flex items-center justify-center gap-2 h-11 rounded-xl bg-white border border-zinc-200 text-zinc-600 font-bold text-sm shadow-sm hover:bg-zinc-50"
        >
          <RefreshCcw className="w-4 h-4" />
          Retake
        </button>
        <button
          onClick={onAskAI}
          className="flex-1 flex items-center justify-center gap-2 h-11 rounded-xl bg-gradient-to-r from-[#1B5E20] to-[#4CAF50] text-white font-bold text-sm shadow-md"
        >
          <MessageSquare className="w-4 h-4" />
          Ask AI
        </button>
      </div>
    </motion.div>
  );
}
