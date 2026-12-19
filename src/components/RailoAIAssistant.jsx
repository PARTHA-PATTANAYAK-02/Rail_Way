import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  FaArrowRight,
  FaCheck,
  FaCloud,
  FaCopy,
  FaCouch,
  FaMagic,
  FaMicrophone,
  FaPaperPlane,
  FaRoute,
  FaStop,
  FaTimes,
  FaTrain,
  FaTrash,
} from "react-icons/fa";
import { useTheme } from "../context/ThemeContext.jsx";
import { askRailoAI } from "../utils/gemini.js";
import { useServerConfig } from "../utils/serverConfig.js";

const STARTERS = [
  {
    icon: FaTrain,
    label: "3A vs 2A",
    prompt: "3A aar 2A-er difference ki?",
    toneLight: "bg-indigo-50 text-indigo-600",
    toneDark: "bg-indigo-500/20 text-indigo-300",
  },
  {
    icon: FaCouch,
    label: "Family berth",
    prompt: "12301-e family-r jonno kon berth bhalo?",
    toneLight: "bg-emerald-50 text-emerald-600",
    toneDark: "bg-emerald-500/20 text-emerald-300",
  },
  {
    icon: FaCloud,
    label: "Fog & delay tips",
    prompt: "Fog-e train delay hole ki korbo?",
    toneLight: "bg-amber-50 text-amber-600",
    toneDark: "bg-amber-500/20 text-amber-300",
  },
  {
    icon: FaRoute,
    label: "HWH → Delhi",
    prompt: "Howrah to Delhi best overnight trains?",
    toneLight: "bg-sky-50 text-sky-600",
    toneDark: "bg-sky-500/20 text-sky-300",
  },
];

const INITIAL_MSG = {
  role: "assistant",
  text: "Hi! Ami **Railo AI**. Banglish, বাংলা, Hindi ba English-e Indian Railways niye jekono proshno koro — berth guide, class comparison, route tips ba transfer advice.",
  actions: [],
};

const HISTORY_KEY = "railo_ai_history_v1";
const VOICE_LANGS = [
  { code: "en-IN", label: "EN", title: "Voice: English (India)" },
  { code: "bn-IN", label: "বাং", title: "Voice: Bengali (India)" },
  { code: "hi-IN", label: "HI", title: "Voice: Hindi (India)" },
];

function loadSavedMessages() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [INITIAL_MSG];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.slice(-30);
    }
  } catch {
    // ignore storage errors
  }
  return [INITIAL_MSG];
}

function getSpeechRecognition() {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

/** Safe inline bold formatter without dangerouslySetInnerHTML */
function renderInlineBold(text) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={idx} className="font-extrabold">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

/** Safe block renderer supporting bullets (- / *) and **bold** */
function renderFormattedMessage(raw, isDark) {
  const lines = String(raw || "")
    .split("\n")
    .filter((l, idx, arr) => !(l.trim() === "" && idx === arr.length - 1));

  return lines.map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={idx} className="h-1.5" />;

    const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      return (
        <div key={idx} className="flex items-start gap-2">
          <span
            className={`mt-[6px] w-1.5 h-1.5 rounded-full shrink-0 ${
              isDark ? "bg-indigo-300" : "bg-indigo-500"
            }`}
          />
          <span className="flex-1">{renderInlineBold(bulletMatch[1])}</span>
        </div>
      );
    }

    return (
      <span key={idx} className="block">
        {renderInlineBold(trimmed)}
      </span>
    );
  });
}

export default function RailoAIAssistant() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState(loadSavedMessages);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [listening, setListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState("en-IN");

  const containerRef = useRef(null);
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);

  const { gemini: configured } = useServerConfig();
  const voiceSupported = Boolean(getSpeechRecognition());

  // Persist chat history in localStorage (last 30 messages)
  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // ignore quota/private-mode errors
    }
  }, [messages]);

  // Stop active microphone cleanly when widget closes or unmounts
  useEffect(() => {
    if (!open && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
      setListening(false);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  // Scroll to newest message smoothly
  useEffect(() => {
    if (!open) return;
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, open]);

  // Focus composer shortly after opening
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 160);
    return () => clearTimeout(t);
  }, [open]);

  // Reliable closing system: Escape key + click outside panel/toggle
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };

    const handlePointerOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerOutside);
    };
  }, [open]);

  const sendMessage = async (rawText) => {
    const trimmed = String(rawText ?? input).trim();
    if (!trimmed || loading) return;

    setError("");
    setInput("");
    const userMsg = { role: "user", text: trimmed };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setLoading(true);

    const activeTrain = searchParams.get("train");
    const activeCode = searchParams.get("code");
    const contextParts = [`path=${pathname}`];
    if (activeTrain) contextParts.push(`activeTrain=${activeTrain}`);
    if (activeCode) contextParts.push(`activeStation=${activeCode}`);

    try {
      const reply = await askRailoAI({
        messages: nextHistory.filter((m) => m !== INITIAL_MSG),
        context: contextParts.join(", "),
      });
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: reply.text,
          actions: reply.actions || [],
        },
      ]);
    } catch (err) {
      setError(err?.message || "Unable to reach Railo AI right now.");
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setMessages([INITIAL_MSG]);
    setError("");
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch {
      // ignore
    }
    inputRef.current?.focus();
  };

  const handleCopy = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(String(text || "").replace(/\*\*/g, ""));
      setCopiedIdx(idx);
      setTimeout(() => {
        setCopiedIdx((cur) => (cur === idx ? null : cur));
      }, 1500);
    } catch {
      // clipboard blocked — fail quietly
    }
  };

  const toggleVoice = () => {
    const SpeechRec = getSpeechRecognition();
    if (!SpeechRec) {
      setError("Voice input is not supported in this browser. Try Chrome or Edge.");
      return;
    }

    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }

    setError("");
    const rec = new SpeechRec();
    rec.lang = voiceLang;
    rec.interimResults = true;
    rec.continuous = false;

    const baseText = input.trim();
    rec.onstart = () => setListening(true);
    rec.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i][0].transcript;
      }
      const next = baseText ? `${baseText} ${transcript.trim()}` : transcript.trim();
      setInput(next);
    };
    rec.onerror = (event) => {
      setListening(false);
      recognitionRef.current = null;
      if (event.error === "not-allowed") {
        setError("Microphone permission denied. Allow mic access in browser settings.");
      } else if (event.error !== "aborted" && event.error !== "no-speech") {
        setError("Could not capture voice input. Please try again.");
      }
    };
    rec.onend = () => {
      setListening(false);
      recognitionRef.current = null;
      inputRef.current?.focus();
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      setListening(false);
      recognitionRef.current = null;
      setError("Unable to start microphone right now.");
    }
  };

  return (
    <>
      {/* Subtle mobile backdrop for clear tap-outside dismissal */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setOpen(false)}
            className="sm:hidden fixed inset-0 z-[79] bg-slate-950/35 backdrop-blur-[2px]"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <div
        ref={containerRef}
        className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-[80] flex flex-col items-end gap-3"
      >
        <AnimatePresence>
          {open && (
            <motion.section
              initial={{ opacity: 0, y: 14, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.93 }}
              transition={{ type: "spring", stiffness: 380, damping: 28 }}
              style={{ transformOrigin: "bottom right" }}
              role="dialog"
              aria-modal="false"
              aria-label="Railo AI Assistant"
              className={`w-[376px] max-w-[calc(100vw-2rem)] h-[520px] max-h-[calc(100dvh-6.25rem)] rounded-[26px] border flex flex-col overflow-hidden backdrop-blur-2xl transition-colors duration-200 ${
                isDark
                  ? "bg-[#0d111a]/92 border-white/14 shadow-[0_28px_72px_rgba(0,0,0,0.65)]"
                  : "bg-white/94 border-slate-200/90 shadow-[0_24px_60px_rgba(15,23,42,0.18)]"
              }`}
            >
              {/* Refined Dual-Theme Header */}
              <div
                className={`px-4 py-3.5 border-b flex items-center justify-between gap-2 shrink-0 ${
                  isDark
                    ? "bg-gradient-to-r from-[#151c2f] via-[#121728] to-[#1d1631] border-white/10"
                    : "bg-gradient-to-r from-indigo-50 via-white to-violet-50 border-slate-200/80"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative w-9 h-9 rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
                    <FaMagic className="w-3.5 h-3.5 text-white rp-keep-white" />
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ${
                        configured ? "bg-emerald-400" : "bg-amber-400"
                      } ${isDark ? "ring-[#141a2b]" : "ring-white"}`}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3
                        className={`text-sm font-extrabold tracking-tight leading-none ${
                          isDark ? "text-white" : "text-slate-900"
                        }`}
                      >
                        Railo AI
                      </h3>
                      <span
                        className={`text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border ${
                          isDark
                            ? "bg-indigo-500/18 border-indigo-400/35 text-indigo-300"
                            : "bg-indigo-50 border-indigo-200 text-indigo-700"
                        }`}
                      >
                        Gemini
                      </span>
                    </div>
                    <p
                      className={`text-[11px] mt-1 truncate ${
                        isDark ? "text-slate-400" : "text-slate-500"
                      }`}
                    >
                      {configured
                        ? "Banglish • বাংলা • English"
                        : "Add GEMINI_API_KEY on server"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {messages.length > 1 && (
                    <button
                      type="button"
                      onClick={handleClear}
                      title="Clear conversation"
                      aria-label="Clear conversation"
                      className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                        isDark
                          ? "border-white/10 bg-white/[0.04] hover:bg-white/[0.1] text-slate-300 hover:text-white"
                          : "border-slate-200 bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      <FaTrash className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    title="Close (Esc)"
                    aria-label="Close Railo AI"
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                      isDark
                        ? "border-white/12 bg-white/[0.06] hover:bg-rose-500/20 hover:border-rose-400/40 text-slate-200 hover:text-rose-200"
                        : "border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-600 hover:text-rose-600"
                    }`}
                  >
                    <FaTimes className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Conversation Area */}
              <div
                className={`flex-1 min-h-0 overflow-y-auto px-3.5 py-3.5 space-y-3.5 ${
                  isDark ? "bg-transparent" : "bg-slate-50/55"
                }`}
              >
                {messages.map((msg, i) => {
                  const isUser = msg.role === "user";
                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.18 }}
                      className={`flex gap-2 ${isUser ? "justify-end" : "items-start"}`}
                    >
                      {!isUser && (
                        <div
                          className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border ${
                            isDark
                              ? "bg-indigo-500/18 border-indigo-400/30 text-indigo-300"
                              : "bg-indigo-50 border-indigo-200/80 text-indigo-600"
                          }`}
                        >
                          <FaMagic className="w-2.5 h-2.5" />
                        </div>
                      )}

                      <div
                        className={`flex flex-col max-w-[84%] ${
                          isUser ? "items-end" : "items-start"
                        }`}
                      >
                        <div
                          className={`group/msg relative rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed space-y-1 ${
                            isUser
                              ? "bg-gradient-to-br from-indigo-600 to-violet-600 text-white rp-keep-white rounded-br-md shadow-md shadow-indigo-500/20"
                              : isDark
                                ? "bg-white/[0.06] border border-white/10 text-slate-100 rounded-tl-md"
                                : "bg-white border border-slate-200/90 text-slate-700 rounded-tl-md shadow-sm"
                          }`}
                        >
                          {renderFormattedMessage(msg.text, isDark)}
                        </div>

                        {!isUser && i > 0 && (
                          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => handleCopy(msg.text, i)}
                              title="Copy reply"
                              className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-lg border transition-colors cursor-pointer ${
                                copiedIdx === i
                                  ? isDark
                                    ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                                    : "bg-emerald-50 border-emerald-200 text-emerald-700"
                                  : isDark
                                    ? "bg-white/[0.04] hover:bg-white/[0.09] border-white/10 text-slate-400 hover:text-slate-200"
                                    : "bg-white hover:bg-slate-100 border-slate-200 text-slate-500 hover:text-slate-700"
                              }`}
                            >
                              {copiedIdx === i ? (
                                <>
                                  <FaCheck className="w-2.5 h-2.5" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <FaCopy className="w-2.5 h-2.5" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>

                            {msg.actions?.map((act) => (
                              <Link
                                key={`${act.label}-${act.to}`}
                                to={act.to}
                                onClick={() => setOpen(false)}
                                className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-xl border transition-all hover:-translate-y-px ${
                                  isDark
                                    ? "bg-indigo-500/16 hover:bg-indigo-500/28 border-indigo-400/35 text-indigo-200"
                                    : "bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-700"
                                }`}
                              >
                                <span>{act.label}</span>
                                <FaArrowRight className="w-2.5 h-2.5" />
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}

                {/* Quick Starter Grid */}
                {messages.length === 1 && !loading && (
                  <div className="pt-1">
                    <p
                      className={`text-[10px] font-mono font-bold uppercase tracking-wider mb-2 px-0.5 ${
                        isDark ? "text-slate-400" : "text-slate-500"
                      }`}
                    >
                      Quick Ask
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {STARTERS.map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.prompt}
                            type="button"
                            onClick={() => sendMessage(item.prompt)}
                            disabled={loading || !configured}
                            className={`group text-left p-2.5 rounded-2xl border transition-all cursor-pointer disabled:opacity-50 ${
                              isDark
                                ? "bg-white/[0.04] hover:bg-white/[0.09] border-white/10 hover:border-indigo-400/45"
                                : "bg-white hover:bg-indigo-50/60 border-slate-200 hover:border-indigo-300 shadow-xs"
                            }`}
                          >
                            <div
                              className={`w-6 h-6 rounded-lg flex items-center justify-center mb-1.5 ${
                                isDark ? item.toneDark : item.toneLight
                              }`}
                            >
                              <Icon className="w-2.5 h-2.5" />
                            </div>
                            <span
                              className={`text-[11px] font-bold block leading-tight ${
                                isDark ? "text-slate-100" : "text-slate-800"
                              }`}
                            >
                              {item.label}
                            </span>
                            <span
                              className={`text-[10px] block mt-0.5 line-clamp-1 ${
                                isDark ? "text-slate-400" : "text-slate-500"
                              }`}
                            >
                              {item.prompt}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {loading && (
                  <div className="flex items-start gap-2">
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border ${
                        isDark
                          ? "bg-indigo-500/18 border-indigo-400/30 text-indigo-300"
                          : "bg-indigo-50 border-indigo-200/80 text-indigo-600"
                      }`}
                    >
                      <FaMagic className="w-2.5 h-2.5 animate-pulse" />
                    </div>
                    <div
                      className={`rounded-2xl rounded-tl-md px-3.5 py-2.5 border flex items-center gap-1.5 ${
                        isDark
                          ? "bg-white/[0.06] border-white/10"
                          : "bg-white border-slate-200/90 shadow-sm"
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce" />
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-bounce"
                        style={{ animationDelay: "120ms" }}
                      />
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-fuchsia-400 animate-bounce"
                        style={{ animationDelay: "240ms" }}
                      />
                    </div>
                  </div>
                )}

                {error && (
                  <div
                    className={`rounded-xl px-3 py-2 border text-[11px] font-medium ${
                      isDark
                        ? "bg-rose-500/15 border-rose-400/35 text-rose-200"
                        : "bg-rose-50 border-rose-200 text-rose-700"
                    }`}
                  >
                    {error}
                  </div>
                )}

                <div ref={endRef} />
              </div>

              {/* Dual-Theme Composer with Voice Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className={`p-3 border-t shrink-0 ${
                  isDark
                    ? "bg-[#0a0e16]/90 border-white/10"
                    : "bg-white border-slate-200/85"
                }`}
              >
                {voiceSupported && (
                  <div className="flex items-center justify-between mb-2 px-0.5">
                    <div className="flex items-center gap-1">
                      <span
                        className={`text-[9.5px] font-mono uppercase tracking-wider mr-1 ${
                          isDark ? "text-slate-500" : "text-slate-400"
                        }`}
                      >
                        Mic:
                      </span>
                      {VOICE_LANGS.map((vl) => {
                        const selected = voiceLang === vl.code;
                        return (
                          <button
                            key={vl.code}
                            type="button"
                            title={vl.title}
                            onClick={() => setVoiceLang(vl.code)}
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border transition-colors cursor-pointer ${
                              selected
                                ? isDark
                                  ? "bg-indigo-500/25 border-indigo-400/50 text-indigo-200"
                                  : "bg-indigo-50 border-indigo-300 text-indigo-700"
                                : isDark
                                  ? "border-white/10 text-slate-400 hover:text-slate-200"
                                  : "border-slate-200 text-slate-500 hover:text-slate-800"
                            }`}
                          >
                            {vl.label}
                          </button>
                        );
                      })}
                    </div>
                    {listening && (
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-rose-500 animate-pulse">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                        Listening...
                      </span>
                    )}
                  </div>
                )}

                <div
                  className={`flex items-center gap-1.5 rounded-2xl border px-3 py-1.5 transition-all ${
                    listening
                      ? "border-rose-400 ring-2 ring-rose-500/25 " +
                        (isDark ? "bg-rose-500/10" : "bg-rose-50/70")
                      : isDark
                        ? "bg-white/[0.06] border-white/12 focus-within:border-indigo-400/70 focus-within:ring-2 focus-within:ring-indigo-500/20"
                        : "bg-slate-50 border-slate-200 focus-within:bg-white focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-500/15"
                  }`}
                >
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={loading || !configured}
                    placeholder={
                      listening
                        ? "Speak now..."
                        : configured
                          ? "Ask or tap mic (EN / বাং / HI)..."
                          : "Set GEMINI_API_KEY on server"
                    }
                    className={`bg-transparent text-xs focus:outline-none flex-1 min-w-0 ${
                      isDark
                        ? "text-white placeholder-slate-400"
                        : "text-slate-900 placeholder-slate-400"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={toggleVoice}
                    disabled={loading || !configured}
                    title={listening ? "Stop listening" : "Voice input"}
                    aria-label={listening ? "Stop voice input" : "Start voice input"}
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 transition-all cursor-pointer disabled:opacity-35 ${
                      listening
                        ? "bg-rose-500 border-rose-400 text-white rp-keep-white animate-pulse shadow-md shadow-rose-500/35"
                        : isDark
                          ? "bg-white/[0.06] hover:bg-indigo-500/25 border-white/12 text-slate-300 hover:text-indigo-200"
                          : "bg-white hover:bg-indigo-50 border-slate-200 text-slate-500 hover:text-indigo-600"
                    }`}
                  >
                    {listening ? (
                      <FaStop className="w-2.5 h-2.5 rp-keep-white" />
                    ) : (
                      <FaMicrophone className="w-3 h-3" />
                    )}
                  </button>
                  <button
                    type="submit"
                    disabled={loading || !input.trim() || !configured}
                    aria-label="Send message"
                    className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 disabled:opacity-35 flex items-center justify-center text-white rp-keep-white shrink-0 shadow-sm shadow-indigo-500/30 transition-all cursor-pointer"
                  >
                    <FaPaperPlane className="w-3 h-3" />
                  </button>
                </div>
                <div className="flex items-center justify-between mt-1.5 px-1">
                  <span
                    className={`text-[9.5px] ${
                      isDark ? "text-slate-500" : "text-slate-400"
                    }`}
                  >
                    Chat saved locally • verify live data on Railo.
                  </span>
                  <span
                    className={`hidden sm:inline text-[9px] font-mono px-1.5 py-0.5 rounded border ${
                      isDark
                        ? "border-white/10 text-slate-400 bg-white/[0.03]"
                        : "border-slate-200 text-slate-400 bg-slate-50"
                    }`}
                  >
                    Esc to close
                  </span>
                </div>
              </form>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Floating Toggle Pill — native to both Light & Dark */}
        <motion.button
          type="button"
          onClick={() => setOpen((o) => !o)}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.94 }}
          aria-expanded={open}
          aria-label={open ? "Close Railo AI" : "Open Railo AI"}
          className={`h-12 px-4 rounded-full border flex items-center gap-2 cursor-pointer transition-shadow ${
            open
              ? isDark
                ? "bg-[#161c2c]/95 border-white/20 text-white shadow-xl shadow-black/50"
                : "bg-white/95 border-slate-300 text-slate-800 shadow-xl shadow-slate-900/15"
              : "bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 border-white/25 text-white rp-keep-white shadow-xl shadow-indigo-600/35 hover:shadow-indigo-500/45"
          }`}
        >
          <motion.span
            animate={{ rotate: open ? 90 : 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
            className="flex items-center justify-center"
          >
            {open ? (
              <FaTimes className="w-4 h-4" />
            ) : (
              <FaMagic className="w-3.5 h-3.5 rp-keep-white" />
            )}
          </motion.span>
          <span
            className={`text-xs font-extrabold tracking-wide hidden sm:inline ${
              open ? "" : "rp-keep-white"
            }`}
          >
            {open ? "Close" : "Railo AI"}
          </span>
        </motion.button>
      </div>
    </>
  );
}
