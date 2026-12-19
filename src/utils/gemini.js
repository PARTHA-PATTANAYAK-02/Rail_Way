/**
 * Lightweight Google AI Studio (Gemini) helper for Railo.
 * Verified live working models (with automatic fallback on 429/404/timeout).
 *
 * Security notes:
 * - Reads key from Vite env `VITE_GEMINI_API_KEY`; never logs or prints it.
 * - Sends key in `x-goog-api-key` header instead of URL query string.
 * - For public deployments, restrict the key by HTTP referrer in Google Cloud
 *   Console or move calls behind a small server-side proxy (`/api/gemini`).
 */

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const MODEL_CHAIN = [
  "gemini-flash-lite-latest",
  "gemini-3.1-flash-lite-preview",
  "gemini-3-flash-preview",
];

const ALLOWED_ROUTE_PREFIXES = [
  "/live",
  "/schedule",
  "/coaches",
  "/platform",
  "/route",
  "/delay",
  "/seats",
  "/fare",
  "/between",
  "/station",
  "/alerts",
  "/planner",
  "/explore",
  "/pnr",
];

const SUMMARY_CACHE_PREFIX = "railo_ai_v1:";
const SUMMARY_TTL_MS = 10 * 60 * 1000; // 10 minutes

export function isGeminiConfigured() {
  return Boolean(import.meta.env.VITE_GEMINI_API_KEY?.trim());
}

function readSummaryCache(key) {
  try {
    const raw = sessionStorage.getItem(SUMMARY_CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Date.now() - parsed.ts < SUMMARY_TTL_MS) {
      return parsed.text;
    }
    sessionStorage.removeItem(SUMMARY_CACHE_PREFIX + key);
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeSummaryCache(key, text) {
  try {
    sessionStorage.setItem(
      SUMMARY_CACHE_PREFIX + key,
      JSON.stringify({ ts: Date.now(), text })
    );
  } catch {
    // ignore storage errors
  }
}

async function generateWithFallback({
  contents,
  systemInstruction,
  maxOutputTokens = 450,
  temperature = 0.45,
}) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "Gemini API key is not configured. Add VITE_GEMINI_API_KEY in .env and restart the dev server."
    );
  }

  let lastStatus = 0;
  let lastMessage = "";

  for (const model of MODEL_CHAIN) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 16000);
    try {
      const res = await fetch(`${GEMINI_BASE}/${model}:generateContent`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: systemInstruction
            ? { parts: [{ text: systemInstruction }] }
            : undefined,
          contents,
          generationConfig: {
            maxOutputTokens,
            temperature,
          },
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        lastStatus = res.status;
        try {
          const errJson = await res.json();
          lastMessage = errJson?.error?.message || "";
        } catch {
          // ignore
        }
        // Try next model on rate limit / not found / server hiccup
        if (res.status === 429 || res.status === 404 || res.status >= 500) {
          continue;
        }
        break;
      }

      const json = await res.json();
      const text = (json?.candidates?.[0]?.content?.parts || [])
        .map((p) => p?.text || "")
        .join("")
        .trim();

      if (text) return text;
    } catch (err) {
      if (err?.name === "AbortError") {
        lastMessage = "Request timed out.";
      }
      continue;
    } finally {
      clearTimeout(timer);
    }
  }

  if (lastStatus === 429) {
    throw new Error("Gemini free-tier rate limit reached. Wait a moment and retry.");
  }
  if (lastStatus === 400 || lastStatus === 401 || lastStatus === 403) {
    throw new Error(
      lastMessage || "Gemini API key was rejected. Check VITE_GEMINI_API_KEY in .env."
    );
  }
  throw new Error(lastMessage || "Unable to reach Gemini AI right now. Please try again.");
}

const ASSISTANT_SYSTEM_PROMPT = `You are "Railo AI", a concise, practical Indian Railways travel assistant inside the Railo web app.

Rules:
1. Mirror the user's language naturally (Banglish/Bengali in Latin script, Bangla script, Hindi, or English). Keep answers short (2–5 sentences or tight bullets).
2. NEVER invent or guess real-time/live data: live GPS location, current delay today, seat availability count, official ticket fare, or PNR confirmation status. Clearly tell the user to check the matching Railo tool instead.
3. You ARE great at explaining: train classes (1A/2A/3A/3E/SL/CC/EC/2S), berth comfort & coach recommendations (LB/MB/UB/SL/SU), connecting journey buffer tips, packing/fog/delay advice, popular Indian Railways routes/trains, and railway terms.
4. When a specific Railo page helps, append at most ONE JSON block at the very end using ONLY these route prefixes:
   /live, /schedule, /coaches, /platform, /route, /delay, /seats, /fare, /between, /station, /alerts, /planner, /explore, /pnr
   Example format (exact fence):
   \`\`\`actions
   [{"label":"Live 12301","to":"/live?train=12301"},{"label":"Coach Layout","to":"/coaches?train=12301"}]
   \`\`\`
   Max 3 actions. Omit the block if not needed. Do not use HTML.`;

function extractActions(rawText) {
  const regex = /```actions\s*([\s\S]*?)```/i;
  const match = rawText.match(regex);
  if (!match) return { text: rawText.trim(), actions: [] };

  const cleanText = rawText.replace(regex, "").trim();
  let actions = [];
  try {
    const parsed = JSON.parse(match[1]);
    if (Array.isArray(parsed)) {
      actions = parsed
        .filter((a) => {
          if (!a || typeof a.label !== "string" || typeof a.to !== "string") {
            return false;
          }
          const to = a.to.trim();
          return ALLOWED_ROUTE_PREFIXES.some(
            (prefix) =>
              to === prefix ||
              to.startsWith(`${prefix}?`) ||
              to.startsWith(`${prefix}/`)
          );
        })
        .slice(0, 3)
        .map((a) => ({
          label: a.label.trim().slice(0, 36),
          to: a.to.trim(),
        }));
    }
  } catch {
    actions = [];
  }
  return { text: cleanText, actions };
}

export async function askRailoAI({ messages = [], context = "" }) {
  const trimmedHistory = messages.slice(-8).map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: String(m.text || "").slice(0, 1200) }],
  }));

  const sys = context
    ? `${ASSISTANT_SYSTEM_PROMPT}\n\nCurrent user page context: ${context}`
    : ASSISTANT_SYSTEM_PROMPT;

  const raw = await generateWithFallback({
    contents: trimmedHistory,
    systemInstruction: sys,
    maxOutputTokens: 420,
    temperature: 0.45,
  });

  return extractActions(raw);
}

export async function summarizeDelayRisk({
  trainNumber,
  trainName,
  punctuality,
  avgArrDelay,
  avgDepDelay,
  worstStop,
  topStops = [],
  lang = "en",
}) {
  const cacheKey = `delay:${trainNumber}:${lang}:${avgArrDelay}:${avgDepDelay}`;
  const cached = readSummaryCache(cacheKey);
  if (cached) return cached;

  const langHint =
    lang === "bn"
      ? "Write in natural, clear Bengali (বাংলা)."
      : lang === "hi"
        ? "Write in clear Hindi."
        : "Write in clear, concise English.";

  const prompt = `Analyze this Indian Railways historical delay summary for train ${trainNumber} (${trainName}).
${langHint}
Return exactly 3 short bullet lines (no markdown headers, no tables, no invented live status):
- Punctuality verdict (safe / moderate / delay-prone)
- Where delay typically peaks
- Practical boarding/buffer tip for passengers

Data:
- Punctuality: ${punctuality}%
- Avg arrival delay: ${avgArrDelay} min
- Avg departure delay: ${avgDepDelay} min
- Worst stop: ${worstStop || "N/A"}
- Top delayed stops: ${topStops.map((s) => `${s.name} (+${s.delay}m)`).join(", ") || "N/A"}`;

  const text = await generateWithFallback({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    maxOutputTokens: 240,
    temperature: 0.3,
  });

  writeSummaryCache(cacheKey, text);
  return text;
}

export async function summarizeAlertsDigest({ summary = {}, trains = [], lang = "en" }) {
  const bucket = Math.floor(Date.now() / SUMMARY_TTL_MS);
  const cacheKey = `alerts:${lang}:${summary.total ?? 0}:${bucket}`;
  const cached = readSummaryCache(cacheKey);
  if (cached) return cached;

  const langHint =
    lang === "bn"
      ? "Write in natural, clear Bengali (বাংলা)."
      : lang === "hi"
        ? "Write in clear Hindi."
        : "Write in clear, concise English.";

  const sample = trains.slice(0, 10).map((t) => ({
    num: t.trainNumber,
    name: t.trainName,
    type: t.primaryType,
    from: t.sourceStationCode,
    to: t.destinationStationCode,
  }));

  const prompt = `Summarize today's Indian Railways service exceptions for commuters.
${langHint}
Return exactly 3 tight bullet lines (no headers, no extra intro, strictly use provided data):
- Scale of disruption today (total, cancelled vs diverted vs rescheduled)
- Notable affected routes/corridors from the sample
- Quick action advice before leaving for the station

Counts: total=${summary.total ?? 0}, cancelled=${summary.cancelled ?? 0}, partiallyCancelled=${summary.partiallyCancelled ?? 0}, diverted=${summary.diverted ?? 0}, rescheduled=${summary.rescheduled ?? 0}
Sample affected trains: ${JSON.stringify(sample)}`;

  const text = await generateWithFallback({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    maxOutputTokens: 260,
    temperature: 0.3,
  });

  writeSummaryCache(cacheKey, text);
  return text;
}
