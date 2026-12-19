import axios from "axios";

const fetchApi = axios.create({
  baseURL: "https://api.railradar.in/v1",
  timeout: 15000,
  headers: {
    Authorization: `Bearer ${import.meta.env.VITE_API_KEY}`,
  },
});

// Cache TTLs to protect RailRadar free-tier monthly quota (500 req/month)
export const CACHE_TTL = {
  LOOKUP: 7 * 24 * 60 * 60 * 1000, // 7 days (trains, stations, train types)
  STATIC: 24 * 60 * 60 * 1000, // 24 hours (schedules, coaches, delay, route, filters)
  ALERTS: 15 * 60 * 1000, // 15 minutes (exceptions feed & summary)
  LIVE_SHORT: 2 * 60 * 1000, // 2 minutes (station live board tab switches)
};

const CACHE_PREFIX = "railo_cache_v1:";
const memoryCache = new Map();
const inflightRequests = new Map();

function readCacheEntry(key, ttlMs) {
  const now = Date.now();
  const mem = memoryCache.get(key);
  if (mem && now - mem.ts < ttlMs) {
    return mem.data;
  }
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.ts === "number" && now - parsed.ts < ttlMs) {
      memoryCache.set(key, parsed);
      return parsed.data;
    }
    localStorage.removeItem(CACHE_PREFIX + key);
  } catch {
    // ignore storage errors / invalid JSON
  }
  return null;
}

function writeCacheEntry(key, data) {
  const entry = { ts: Date.now(), data };
  memoryCache.set(key, entry);
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // QuotaExceededError or private mode — memoryCache still protects this session
  }
}

/**
 * Cached GET wrapper around `fetchApi`:
 * - Checks in-memory + localStorage cache within `ttlMs`
 * - Deduplicates concurrent in-flight requests (prevents StrictMode double billing)
 * - Returns an Axios-like `{ data, fromCache: boolean }` object
 */
export async function cachedGet(
  url,
  { ttlMs = CACHE_TTL.STATIC, force = false } = {}
) {
  if (!force && ttlMs > 0) {
    const cached = readCacheEntry(url, ttlMs);
    if (cached !== null) {
      return { data: cached, fromCache: true };
    }
  }

  if (!force && inflightRequests.has(url)) {
    return inflightRequests.get(url);
  }

  const req = fetchApi
    .get(url)
    .then((res) => {
      if (ttlMs > 0 && res?.data !== undefined) {
        writeCacheEntry(url, res.data);
      }
      return { data: res.data, fromCache: false };
    })
    .finally(() => {
      inflightRequests.delete(url);
    });

  inflightRequests.set(url, req);
  return req;
}

// Lookup caches (in-memory + 7-day persistent localStorage cache)
let trainsCache = null;
let stationsCache = null;

/**
 * Normalize lookup payloads that may come back as either:
 * - an object map: { "12301": "Howrah Rajdhani" }
 * - an array of tuples: [["AA", "ATARIA"], ...]
 */
export function normalizeTrainsLookup(rawData) {
  if (!rawData) return [];
  if (Array.isArray(rawData)) {
    return rawData
      .filter((item) => Array.isArray(item) && item.length >= 2)
      .map(([number, name]) => ({
        number: String(number),
        name: String(name),
      }));
  }
  return Object.entries(rawData).map(([number, name]) => ({
    number: String(number),
    name: String(name),
  }));
}

export function normalizeStationsLookup(rawData) {
  if (!rawData) return [];
  if (Array.isArray(rawData)) {
    return rawData
      .filter((item) => Array.isArray(item) && item.length >= 2)
      .map(([code, name]) => ({
        code: String(code).toUpperCase(),
        name: String(name),
      }));
  }
  return Object.entries(rawData).map(([code, name]) => ({
    code: String(code).toUpperCase(),
    name: String(name),
  }));
}

export async function getTrainsLookup() {
  if (trainsCache) return trainsCache;
  const res = await cachedGet("/lookup/trains", { ttlMs: CACHE_TTL.LOOKUP });
  const list = normalizeTrainsLookup(res.data?.data);
  trainsCache = list;
  return list;
}

export async function getStationsLookup() {
  if (stationsCache) return stationsCache;
  const res = await cachedGet("/lookup/stations", { ttlMs: CACHE_TTL.LOOKUP });
  const list = normalizeStationsLookup(res.data?.data);
  stationsCache = list;
  return list;
}

/**
 * Extract a clean 4-5 digit train number from raw input like:
 * "12301", "Rajdhani (12301)", "12301 - Howrah Rajdhani"
 */
export function extractTrainNumber(input = "") {
  const str = String(input).trim();
  const match = str.match(/\b(\d{4,5})\b/);
  if (match) return match[1];
  return str.replace(/\s+/g, "");
}

/**
 * Extract a human-readable message & error metadata from axios errors
 */
export function parseApiError(err, fallback = "Something went wrong. Please try again.") {
  if (err?.response) {
    const status = err.response.status;
    const apiErr = err.response.data?.error;
    const apiMsg =
      typeof apiErr === "string"
        ? apiErr
        : apiErr?.message || err.response.data?.message;
    const code = typeof apiErr === "object" ? apiErr?.code : undefined;

    if (status === 400) {
      return {
        status,
        code,
        message: apiMsg || "Invalid input or parameters. Please verify and try again.",
      };
    }
    if (status === 401) {
      return {
        status,
        code,
        message: apiMsg || "API authorization failed. Please check your VITE_API_KEY.",
      };
    }
    if (status === 403) {
      return {
        status,
        code,
        isPlanRestricted: code === "PLAN_UPGRADE_REQUIRED",
        message:
          apiMsg ||
          "This endpoint requires an upgraded RailRadar API subscription.",
      };
    }
    if (status === 404) {
      return {
        status,
        code,
        message: apiMsg || "Requested record was not found.",
      };
    }
    if (status === 429) {
      return {
        status,
        code,
        message: apiMsg || "API rate limit reached. Please wait a moment and retry.",
      };
    }
    if (status >= 500) {
      return {
        status,
        code,
        message: "Railway data service is temporarily unavailable. Please retry shortly.",
      };
    }
    return { status, code, message: apiMsg || fallback };
  }

  if (err?.code === "ECONNABORTED") {
    return {
      status: 0,
      code: "TIMEOUT",
      message: "Request timed out. The railway API took too long to respond.",
    };
  }

  if (err?.request) {
    return {
      status: 0,
      code: "NETWORK",
      message: "Unable to reach the railway API. Please check your internet connection.",
    };
  }

  return { status: 0, code: "UNKNOWN", message: fallback };
}

/**
 * Format either ISO timestamp ("2026-12-18T16:50:00+05:30") or "HH:mm" to "4:50 PM"
 */
export function formatTime12(time) {
  if (!time) return "";
  const str = String(time).trim();

  // Plain HH:mm format
  const hmMatch = str.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (hmMatch) {
    let h = parseInt(hmMatch[1], 10);
    const m = hmMatch[2];
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
  }

  // ISO timestamp
  const date = new Date(str);
  if (!isNaN(date.getTime())) {
    let h = date.getHours();
    const m = String(date.getMinutes()).padStart(2, "0");
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
  }

  return str;
}

/**
 * Format duration in minutes to "17h 15m" / "5h" / "45m"
 */
export function formatDuration(minutes) {
  if (minutes === null || minutes === undefined || isNaN(minutes)) return "—";
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h`;
  return `${mins}m`;
}

/**
 * Safely format a date string ("YYYY-MM-DD" or ISO) without UTC day-shift bugs
 */
export function formatShortDate(dateInput, dayOffset = 1) {
  if (!dateInput) return "";
  let d;
  if (typeof dateInput === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    const [y, m, day] = dateInput.split("-").map(Number);
    d = new Date(y, m - 1, day);
  } else {
    d = new Date(dateInput);
  }
  if (isNaN(d.getTime())) return "";
  if (dayOffset > 1) {
    d.setDate(d.getDate() + (dayOffset - 1));
  }
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

/**
 * Append RailRadar `lang` query param when non-English is selected (e.g. "bn", "hi")
 */
export function withLang(path, lang) {
  if (!lang || lang === "en") return path;
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}lang=${encodeURIComponent(lang)}`;
}

export default fetchApi;
