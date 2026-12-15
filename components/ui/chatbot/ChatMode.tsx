import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, X, Leaf } from "lucide-react";
import { ScanContext } from "./types";

// ─── Types ───────────────────────────────────────────────────────────────────
type Role = "user" | "bot";
interface Message {
  id: string;
  role: Role;
  text: string;
  ts: string;
}

const CHAT_STORAGE_KEY = "kisan-guide-chat-messages";

function isStoredMessage(value: unknown): value is Message {
  return value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    "id" in value && typeof value.id === "string" &&
    "role" in value && (value.role === "user" || value.role === "bot") &&
    "text" in value && typeof value.text === "string" &&
    "ts" in value && typeof value.ts === "string";
}

// ─── Mock Knowledge Base ─────────────────────────────────────────────────────
const RESPONSES: { keywords: string[]; answer: string }[] = [
  {
    keywords: ["protect", "protection", "pesticide", "pest"],
    answer: "🌾 For optimal crop protection, use AgriShield Pro for broad-spectrum pest control. Apply early morning or late evening. Always wear PPE and follow the dosage guide on the label.",
  },
  {
    keywords: ["fungicide", "fungal", "mold", "disease", "blight"],
    answer: "🍃 Fungal diseases are best managed with CropGuard Max. Apply preventively 7–10 days before expected wet weather. Our EcoGreen line is certified for organic fields.",
  },
  {
    keywords: ["fertilizer", "fertilise", "nutrient", "growth", "yield"],
    answer: "📈 Pair our Smart Fertilizer range with your regular pesticide schedule. Balanced NPK ratios improve yield by up to 32%. Check our crop-specific guides in the dashboard.",
  },
  {
    keywords: ["organic", "eco", "natural", "safe", "certified"],
    answer: "🌿 Our EcoGreen lineup is fully ISO-certified for organic farming. Look for the green leaf badge on any product to confirm organic compatibility.",
  },
  {
    keywords: ["delivery", "shipping", "order", "fast"],
    answer: "🚚 We offer nationwide fast delivery — most orders reach your farm within 2–3 business days. Bulk orders qualify for our express farm-door delivery service.",
  },
  {
    keywords: ["rain", "weather", "water", "irrigation"],
    answer: "🌧️ Our premium formulations feature advanced rainfast technology. If the product dries for at least 2 hours before rainfall, efficacy is maintained. No re-application needed!",
  },
  {
    keywords: ["price", "cost", "discount", "bulk", "offer"],
    answer: "💰 We offer tiered bulk pricing for cooperatives and large-scale farmers. Contact our sales team via the Contact section for a custom quote.",
  },
  {
    keywords: ["hello", "hi", "hey", "start"],
    answer: "👋 Hello, farmer! I'm your Kisan Guide assistant. Ask me anything about crop protection, products, delivery, or organic farming. How can I help?",
  },
];

const FALLBACK = "🌱 Great question! Our AI agronomist team will have a precise answer for you soon. In the meantime, visit our Contact section for expert support.";

function getResponse(input: string, context?: ScanContext | null): string {
  const lower = input.toLowerCase();

  // Context-aware logic
  if (context && (lower.includes("fix") || lower.includes("this") || lower.includes("help") || lower.includes("what"))) {
    return context.issue
      ? `The image model detected "${context.issue}" with ${context.confidence}% confidence. This result is not a confirmed diagnosis or treatment recommendation. Please consult a qualified agricultural expert before applying any treatment.`
      : "The image model did not return a likely match. Try a clear photo of the affected crop, or consult a qualified agricultural expert.";
  }

  for (const { keywords, answer } of RESPONSES) {
    if (keywords.some((kw) => lower.includes(kw))) return answer;
  }
  return FALLBACK;
}

function timestamp() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function getInitialMessages(): Message[] {
  const welcomeMessage: Message = {
    id: "welcome",
    role: "bot",
    text: "👋 Hi! I'm your Kisan Guide assistant. Ask me anything about crop protection, products, or smart farming!",
    ts: timestamp(),
  };
  if (typeof window === "undefined") return [welcomeMessage];

  try {
    const savedMessages = window.localStorage.getItem(CHAT_STORAGE_KEY);
    if (!savedMessages) return [welcomeMessage];

    const parsed: unknown = JSON.parse(savedMessages);
    if (!Array.isArray(parsed)) throw new Error("Saved chat history is not a message list.");
    const restoredMessages = parsed.filter(isStoredMessage);
    if (restoredMessages.length !== parsed.length) {
      console.error("Some invalid saved chat messages were skipped.");
    }
    return restoredMessages.length > 0 || parsed.length === 0 ? restoredMessages : [welcomeMessage];
  } catch (error) {
    console.error("Could not restore saved chat history:", error);
    try {
      window.localStorage.removeItem(CHAT_STORAGE_KEY);
    } catch (storageError) {
      console.error("Could not remove invalid saved chat history:", storageError);
    }
    return [welcomeMessage];
  }
}

interface Props {
  scanContext: ScanContext | null;
  clearContext: () => void;
}

export function ChatMode({ scanContext, clearContext }: Props) {
  const [messages, setMessages] = useState<Message[]>(getInitialMessages);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages));
    } catch (error) {
      console.error("Could not save chat history:", error);
    }
  }, [messages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing, scanContext]);

  // If scanContext is newly added, we don't necessarily push a message, but we show a badge.
  // The badge acts as visual proof to the user that AI is aware.

  const send = async () => {
    const text = input.trim();
    if (!text || text.length > 1000 || typing) return;

    const userMsg: Message = { id: crypto.randomUUID(), role: "user", text, ts: timestamp() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setTyping(true);

    let reply = getResponse(text, scanContext);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: messages.slice(-20).map((message) => ({
            role: message.role === "bot" ? "assistant" : "user",
            text: message.text,
          })),
        }),
      });
      const result: unknown = await response.json();
      if (
        response.ok &&
        result && typeof result === "object" &&
        (!("fallback" in result) || result.fallback !== true) &&
        "reply" in result && typeof result.reply === "string" && result.reply.trim()
      ) {
        reply = result.reply.trim();
      }
    } catch {
      // Keep the existing keyword replies available when the API cannot be reached.
    }

    setTyping(false);
    const botMsg: Message = {
      id: crypto.randomUUID(),
      role: "bot",
      text: reply,
      ts: timestamp(),
    };
    setMessages((prev) => [...prev, botMsg]);
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#f8faf8] relative" style={{ backgroundImage: "radial-gradient(#1B5E20 0.5px, transparent 0.5px)", backgroundSize: "18px 18px" }}>

      {/* Context Badge */}
      <AnimatePresence>
        {scanContext && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="absolute top-2 left-4 right-4 z-20 bg-white/90 backdrop-blur-md rounded-xl p-3 border border-green-200 shadow-[0_4px_12px_rgba(76,175,80,0.1)] flex justify-between items-start"
          >
            <div className="flex gap-2">
              <div className="mt-0.5 text-[#4CAF50]">
                <Leaf className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <span className="font-bold text-[#1B5E20]">Crop context attached</span>
                <p className="text-zinc-600 truncate max-w-[200px]">{scanContext.issue}</p>
              </div>
            </div>
            <button onClick={clearContext} className="w-5 h-5 rounded-full bg-zinc-100 flex items-center justify-center hover:bg-zinc-200 text-zinc-500 transition-colors">
              <X className="w-3 h-3" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {/* Adds padding to top if context badge is present so messages don't hide behind it */}
        {scanContext && <div className="h-12 flex-shrink-0" />}

        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 400, damping: 28 }}
              className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`
                  max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed font-medium shadow-sm
                  ${msg.role === "user"
                    ? "bg-gradient-to-br from-[#2E7D32] to-[#4CAF50] text-white rounded-br-sm"
                    : "bg-white border border-zinc-100 text-zinc-700 rounded-tl-sm"
                  }
                `}
              >
                {msg.text}
              </div>
              <span className="text-[10px] text-zinc-400 mt-1 px-1">{msg.ts}</span>
            </motion.div>
          ))}

          {typing && (
            <motion.div
              key="typing"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="flex items-start gap-2"
            >
              <div className="bg-white border border-zinc-100 px-4 py-3 rounded-2xl rounded-tl-sm shadow-sm flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-[#4CAF50] rounded-full animate-bounce [animation-delay:-0.3s]" />
                <span className="w-1.5 h-1.5 bg-[#4CAF50] rounded-full animate-bounce [animation-delay:-0.15s]" />
                <span className="w-1.5 h-1.5 bg-[#4CAF50] rounded-full animate-bounce" />
              </div>
              <span className="text-[10px] text-zinc-400 self-end mb-1">typing…</span>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>

      <div className="px-4 py-3 bg-white border-t border-zinc-100 flex items-center gap-2 rounded-b-3xl">
        <div className="flex-1 relative">
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            maxLength={1000}
            placeholder="Ask about crops, products…"
            disabled={typing}
            className="
              w-full h-10 pl-4 pr-4 rounded-full text-sm
              bg-zinc-50 border border-zinc-200
              focus:outline-none focus:border-[#4CAF50] focus:ring-2 focus:ring-[#4CAF50]/20
              transition-all duration-200 text-zinc-700 placeholder:text-zinc-400
              disabled:opacity-60
            "
          />
        </div>
        <motion.button
          whileTap={{ scale: 0.9 }}
          whileHover={{ scale: 1.05 }}
          onClick={send}
          disabled={typing || !input.trim()}
          className="
            w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0
            bg-gradient-to-br from-[#2E7D32] to-[#4CAF50]
            shadow-[0_4px_16px_rgba(76,175,80,0.4)]
            hover:shadow-[0_6px_20px_rgba(76,175,80,0.6)]
            disabled:opacity-50 disabled:cursor-not-allowed
            transition-all duration-200
          "
          aria-label="Send message"
        >
          <Send className="w-4 h-4 text-white hover:translate-x-0.5 transition-transform" />
        </motion.button>
      </div>
    </div>
  );
}
