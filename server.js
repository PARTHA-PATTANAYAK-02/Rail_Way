/* global process */
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Lightweight zero-dependency .env loader for local development.
 * Existing process.env values (e.g. Render dashboard env vars) always take priority.
 */
function loadLocalEnv() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) return;
  try {
    const raw = fs.readFileSync(envPath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (key && process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  } catch {
    // ignore unreadable .env
  }
}

loadLocalEnv();

// Server-side-only secrets (also gracefully fall back to legacy VITE_* names locally)
const RAILRADAR_API_KEY = (
  process.env.RAILRADAR_API_KEY ||
  process.env.VITE_API_KEY ||
  ""
).trim();

const RAPIDAPI_KEY = (
  process.env.RAPIDAPI_KEY ||
  process.env.VITE_RAPIDAPI_KEY ||
  ""
).trim();

const RAPIDAPI_HOST = (
  process.env.RAPIDAPI_HOST ||
  process.env.VITE_RAPIDAPI_HOST ||
  "irctc1.p.rapidapi.com"
).trim();

const GEMINI_API_KEY = (
  process.env.GEMINI_API_KEY ||
  process.env.VITE_GEMINI_API_KEY ||
  ""
).trim();

const PORT = Number(process.env.PORT) || 3001;
const DIST_DIR = path.join(__dirname, "dist");

const ALLOWED_GEMINI_MODELS = new Set([
  "gemini-flash-lite-latest",
  "gemini-3.1-flash-lite-preview",
  "gemini-3-flash-preview",
]);

const ALLOWED_RAPID_PATHS = new Set([
  "/api/v2/getFare",
  "/api/v2/checkSeatAvailability",
  "/api/v3/getPNRStatus",
]);

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

// Basic security headers
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "geolocation=(), camera=()");
  next();
});

app.use(express.json({ limit: "256kb" }));

/** Simple per-IP sliding-window rate limiter to protect upstream quotas */
function createRateLimiter({ windowMs, max }) {
  const buckets = new Map();
  return (req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    let list = buckets.get(ip);
    if (!list) {
      list = [];
      buckets.set(ip, list);
    }
    const cutoff = now - windowMs;
    while (list.length > 0 && list[0] <= cutoff) {
      list.shift();
    }
    if (list.length >= max) {
      return res.status(429).json({
        error: { message: "Too many requests. Please slow down and retry shortly." },
      });
    }
    list.push(now);

    // Periodic cleanup so memory never grows unbounded
    if (buckets.size > 2000) {
      for (const [k, v] of buckets) {
        if (v.length === 0 || v[v.length - 1] <= cutoff) buckets.delete(k);
      }
    }
    next();
  };
}

const apiLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 120 });
const geminiLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 20 });

// Lightweight Render health check
app.get("/healthz", (_req, res) => {
  res.json({ ok: true });
});

// Safe capability flags (booleans only — NEVER returns secret values!)
app.get("/api/config", (_req, res) => {
  res.json({
    railradar: Boolean(RAILRADAR_API_KEY),
    rapidapi: Boolean(RAPIDAPI_KEY && RAPIDAPI_HOST),
    gemini: Boolean(GEMINI_API_KEY),
  });
});

// --- 1. RailRadar v1 Proxy (/api/railradar/*) ---
app.use("/api/railradar", apiLimiter, async (req, res) => {
  if (!RAILRADAR_API_KEY) {
    return res.status(503).json({
      error: { message: "RAILRADAR_API_KEY is not configured on the server." },
    });
  }
  if (req.method !== "GET" && req.method !== "POST") {
    return res.status(405).json({ error: { message: "Method not allowed." } });
  }

  // Strictly block path traversal or external host injection
  const subPath = req.url || "/";
  if (!subPath.startsWith("/") || subPath.includes("..") || subPath.startsWith("//")) {
    return res.status(400).json({ error: { message: "Invalid proxy path." } });
  }

  const targetUrl = `https://api.railradar.in/v1${subPath}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 16000);

  try {
    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers: {
        Authorization: `Bearer ${RAILRADAR_API_KEY}`,
        Accept: "application/json",
        ...(req.method === "POST" ? { "Content-Type": "application/json" } : {}),
      },
      body: req.method === "POST" ? JSON.stringify(req.body ?? {}) : undefined,
      signal: controller.signal,
    });

    const contentType = upstream.headers.get("content-type") || "application/json";
    const text = await upstream.text();
    res.status(upstream.status).set("Content-Type", contentType).send(text);
  } catch (err) {
    const timedOut = err?.name === "AbortError";
    res.status(timedOut ? 504 : 502).json({
      error: {
        message: timedOut
          ? "Upstream RailRadar API timed out."
          : "Unable to reach RailRadar API from server.",
      },
    });
  } finally {
    clearTimeout(timer);
  }
});

// --- 2. RapidAPI IRCTC Proxy (/api/rapidapi/*) ---
app.use("/api/rapidapi", apiLimiter, async (req, res) => {
  if (!RAPIDAPI_KEY || !RAPIDAPI_HOST) {
    return res.status(503).json({
      status: false,
      message: "RAPIDAPI_KEY is not configured on the server.",
    });
  }
  if (req.method !== "GET") {
    return res.status(405).json({ status: false, message: "Method not allowed." });
  }

  const cleanPath = req.path || "/";
  if (!ALLOWED_RAPID_PATHS.has(cleanPath)) {
    return res.status(403).json({
      status: false,
      message: "Endpoint not permitted through proxy.",
    });
  }

  const targetUrl = new URL(`https://${RAPIDAPI_HOST}${cleanPath}`);
  for (const [k, v] of Object.entries(req.query || {})) {
    if (typeof v === "string") targetUrl.searchParams.set(k, v);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 16000);

  try {
    const upstream = await fetch(targetUrl.toString(), {
      method: "GET",
      headers: {
        "x-rapidapi-key": RAPIDAPI_KEY,
        "x-rapidapi-host": RAPIDAPI_HOST,
        Accept: "application/json",
      },
      signal: controller.signal,
    });
    const text = await upstream.text();
    res
      .status(upstream.status)
      .set("Content-Type", upstream.headers.get("content-type") || "application/json")
      .send(text);
  } catch (err) {
    const timedOut = err?.name === "AbortError";
    res.status(timedOut ? 504 : 502).json({
      status: false,
      message: timedOut
        ? "Upstream RapidAPI timed out."
        : "Unable to reach RapidAPI from server.",
    });
  } finally {
    clearTimeout(timer);
  }
});

// --- 3. Google AI Studio (Gemini) Proxy (POST /api/gemini) ---
app.post("/api/gemini", geminiLimiter, async (req, res) => {
  if (!GEMINI_API_KEY) {
    return res.status(503).json({
      error: { message: "GEMINI_API_KEY is not configured on the server." },
    });
  }

  const { model, contents, systemInstruction, generationConfig } = req.body || {};
  const chosenModel = ALLOWED_GEMINI_MODELS.has(model)
    ? model
    : "gemini-flash-lite-latest";

  if (!Array.isArray(contents) || contents.length === 0) {
    return res.status(400).json({
      error: { message: "Invalid Gemini request payload." },
    });
  }

  const safeConfig = {
    maxOutputTokens: Math.min(600, Math.max(32, Number(generationConfig?.maxOutputTokens) || 420)),
    temperature: Math.min(1, Math.max(0, Number(generationConfig?.temperature) || 0.45)),
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);

  try {
    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${chosenModel}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": GEMINI_API_KEY,
        },
        body: JSON.stringify({
          systemInstruction: systemInstruction || undefined,
          contents: contents.slice(-10),
          generationConfig: safeConfig,
        }),
        signal: controller.signal,
      }
    );

    const text = await upstream.text();
    res
      .status(upstream.status)
      .set("Content-Type", upstream.headers.get("content-type") || "application/json")
      .send(text);
  } catch (err) {
    const timedOut = err?.name === "AbortError";
    res.status(timedOut ? 504 : 502).json({
      error: {
        message: timedOut
          ? "Gemini API timed out."
          : "Unable to reach Gemini API from server.",
      },
    });
  } finally {
    clearTimeout(timer);
  }
});

// Unknown /api routes return clean 404 JSON
app.use("/api", (_req, res) => {
  res.status(404).json({ error: { message: "API route not found." } });
});

// Serve built Vite SPA static assets
if (fs.existsSync(DIST_DIR)) {
  app.use(
    express.static(DIST_DIR, {
      maxAge: "1h",
      index: false,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith("sw.js") || filePath.endsWith("manifest.webmanifest")) {
          res.setHeader("Cache-Control", "no-cache");
        }
      },
    })
  );

  // Express 5-safe SPA history fallback
  app.use((req, res) => {
    if (req.method !== "GET") {
      return res.status(404).end();
    }
    res.sendFile(path.join(DIST_DIR, "index.html"));
  });
} else {
  app.get("/", (_req, res) => {
    res.send("Railo API proxy is running. Run `npm run build` to serve dist/.");
  });
}

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Railo server listening on port ${PORT}`);
  console.log(
    `Keys configured -> RailRadar: ${Boolean(RAILRADAR_API_KEY)}, RapidAPI: ${Boolean(
      RAPIDAPI_KEY
    )}, Gemini: ${Boolean(GEMINI_API_KEY)}`
  );
});
