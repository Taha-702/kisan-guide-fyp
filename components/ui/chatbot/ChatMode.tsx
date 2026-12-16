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

function getUnavailableMessage(
  reason: "not_configured" | "upstream_unavailable",
  context: ScanContext | null
): string {
  const imageNote = context?.source === "demo"
    ? " The attached crop scan is a random demo sample and is not based on your photo."
    : context?.summary
      ? ` The image analysis noted: ${context.summary} This is not a confirmed diagnosis.`
      : "";

  if (reason === "not_configured") {
    return `The AI assistant is not configured for this deployment. Add GEMINI_API_KEY in Vercel Project Settings → Environment Variables, then redeploy.${imageNote} For crop-specific help, use Nearby Help to contact an agricultural expert.`;
  }

  return `I couldn't reach the AI service just now, so I don't want to guess about your crop.${imageNote} Please try again shortly or use Nearby Help to contact an agricultural expert.`;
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

    let reply: string | null = null;
    let fallbackReason: "not_configured" | "upstream_unavailable" = "upstream_unavailable";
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
          cropContext: scanContext
            ? {
                issue: scanContext.issue,
                summary: scanContext.summary ?? null,
                severity: scanContext.severity,
                medicine: scanContext.medicine,
                confidence: scanContext.confidence,
                source: scanContext.source ?? "demo",
              }
            : undefined,
        }),
      });
      const result: unknown = await response.json();
      if (result && typeof result === "object") {
        if ("fallback" in result && result.fallback === true) {
          if ("reason" in result && result.reason === "not_configured") {
            fallbackReason = "not_configured";
          }
        } else if (response.ok && "reply" in result && typeof result.reply === "string" && result.reply.trim()) {
          reply = result.reply.trim();
        }
      }
      if (!response.ok) {
        console.error("Chat API returned an unsuccessful response:", response.status);
      }
    } catch (error) {
      console.error("Could not reach the chat API:", error);
    }

    setTyping(false);
    const botMsg: Message = {
      id: crypto.randomUUID(),
      role: "bot",
      text: reply ?? getUnavailableMessage(fallbackReason, scanContext),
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
                <p className="text-zinc-600 truncate max-w-[200px]">{scanContext.issue || scanContext.summary || "Image analysis attached"}</p>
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
