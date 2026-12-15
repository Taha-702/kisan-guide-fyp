import { motion } from "framer-motion";
import { AlertTriangle, RefreshCcw, MessageSquare } from "lucide-react";
import { ScanContext } from "./types";

interface Props {
  context: ScanContext;
  onReset: () => void;
  onAskAI: () => void;
}

export function ScanResult({ context, onReset, onAskAI }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col h-full bg-[#f8faf8] overflow-y-auto rounded-b-3xl relative"
    >
      <div className="p-5 space-y-4 pb-24">
        <div className="bg-white rounded-2xl p-4 border border-zinc-100 shadow-sm">
          <h3 className="text-zinc-500 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 mb-3">
            <AlertTriangle className="w-3.5 h-3.5" />
            Image model result
          </h3>
          <p className="text-lg font-extrabold text-zinc-900">
            {context.issue || "No likely match returned"}
          </p>
          {context.issue && (
            <div className="mt-3 flex items-center gap-2">
              <div className="h-1.5 flex-1 bg-zinc-100 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${context.confidence}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="h-full bg-[#4CAF50] rounded-full"
                />
              </div>
              <span className="text-[10px] font-bold text-zinc-400">{context.confidence}% confidence</span>
            </div>
          )}
        </div>

        {context.predictions.length > 1 && (
          <div className="bg-white rounded-2xl p-4 border border-zinc-100 shadow-sm">
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-3">Other model predictions</h4>
            <ul className="space-y-2">
              {context.predictions.slice(1, 4).map((prediction, index) => (
                <li key={`${prediction.class}-${index}`} className="flex justify-between gap-3 text-sm text-zinc-700">
                  <span>{prediction.class}</span>
                  <span>{Math.round(prediction.confidence * 100)}%</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="rounded-2xl bg-amber-50 border border-amber-100 p-4 text-xs leading-relaxed text-amber-900">
          This is an automated image-model prediction, not a confirmed diagnosis or treatment recommendation. Verify the result with a qualified agricultural expert before applying any treatment.
        </p>
      </div>

      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-[#f8faf8] via-[#f8faf8] to-transparent pt-10 flex gap-2">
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
