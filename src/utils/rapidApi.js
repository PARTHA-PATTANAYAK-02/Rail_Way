import axios from "axios";

const RAPID_KEY = import.meta.env.VITE_RAPIDAPI_KEY;
const RAPID_HOST = import.meta.env.VITE_RAPIDAPI_HOST || "irctc1.p.rapidapi.com";

export const hasRapidApi = Boolean(RAPID_KEY && RAPID_HOST);

const rapidClient = axios.create({
  baseURL: `https://${RAPID_HOST}`,
  timeout: 15000,
  headers: {
    "x-rapidapi-key": RAPID_KEY || "",
    "x-rapidapi-host": RAPID_HOST,
  },
});

// Session-level cache so RapidAPI free quota is preserved across page switches
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

function readCache(key) {
  try {
    const raw = sessionStorage.getItem(`rp_${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - parsed.ts > CACHE_TTL_MS) {
      sessionStorage.removeItem(`rp_${key}`);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCache(key, data) {
  try {
    sessionStorage.setItem(
      `rp_${key}`,
      JSON.stringify({ ts: Date.now(), data })
    );
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Official Fare via RapidAPI irctc1 `/api/v2/getFare`
 * Returns `{ general: [...], tatkal: [...] }`
 */
export async function fetchRapidFare({ trainNo, fromCode, toCode }) {
  if (!hasRapidApi) {
    throw new Error("RapidAPI key is not configured.");
  }
  const cacheKey = `fare_${trainNo}_${fromCode}_${toCode}`;
  const hit = readCache(cacheKey);
  if (hit) return hit;

  const res = await rapidClient.get("/api/v2/getFare", {
    params: {
      trainNo: String(trainNo),
      fromStationCode: String(fromCode).toUpperCase(),
      toStationCode: String(toCode).toUpperCase(),
    },
  });

  if (!res.data?.status || !res.data?.data) {
    throw new Error(res.data?.message || "Fare data unavailable from RapidAPI.");
  }

  writeCache(cacheKey, res.data.data);
  return res.data.data;
}

/**
 * Official Live Seat Availability via RapidAPI irctc1 `/api/v2/checkSeatAvailability`
 * Returns normalized `{ classCode, charges, calendar: [...] }`
 */
export async function fetchRapidSeatAvailability({
  trainNo,
  fromCode,
  toCode,
  date,
  classCode,
  quotaCode = "GN",
}) {
  if (!hasRapidApi) {
    throw new Error("RapidAPI key is not configured.");
  }
  const cacheKey = `seat_${trainNo}_${fromCode}_${toCode}_${date}_${classCode}_${quotaCode}`;
  const hit = readCache(cacheKey);
  if (hit) return hit;

  const res = await rapidClient.get("/api/v2/checkSeatAvailability", {
    params: {
      trainNo: String(trainNo),
      fromStationCode: String(fromCode).toUpperCase(),
      toStationCode: String(toCode).toUpperCase(),
      date,
      classType: String(classCode).toUpperCase(),
      quota: String(quotaCode).toUpperCase(),
    },
  });

  if (!res.data?.status || !res.data?.data?.availabilityClassList?.length) {
    throw new Error(
      res.data?.message || "No seat availability returned for this selection."
    );
  }

  const clsBlock = res.data.data.availabilityClassList[0];
  const calendar = (clsBlock.availabilities || []).map((item) => ({
    date: item.date,
    status: item.status,
    statusCode: item.confirmedAvailability
      ? "AVAILABLE"
      : item.type === "RAC" || String(item.status).toUpperCase().includes("RAC")
        ? "RAC"
        : String(item.status).toUpperCase().includes("REGRET")
          ? "REGRET"
          : "WAITLIST",
    isAvailable: Boolean(item.confirmedAvailability),
    confirmationChance:
      typeof item.prediction === "number"
        ? Math.round(item.prediction * 100)
        : null,
  }));

  const normalized = {
    source: "rapidapi",
    trainNumber: res.data.data.trainCode || trainNo,
    classCode: clsBlock.reservationClass || classCode,
    quotaCode,
    charges: clsBlock.charges || null,
    calendar,
    generatedAt: new Date().toISOString(),
  };

  writeCache(cacheKey, normalized);
  return normalized;
}

/**
 * Live 10-digit PNR Status via RapidAPI irctc1 `/api/v3/getPNRStatus`
 */
export async function fetchRapidPnrStatus(pnrNumber) {
  if (!hasRapidApi) {
    throw new Error("RapidAPI key is not configured.");
  }
  const cleanPnr = String(pnrNumber).replace(/\D/g, "");
  if (cleanPnr.length !== 10) {
    throw new Error("Please enter a valid 10-digit PNR number.");
  }

  const res = await rapidClient.get("/api/v3/getPNRStatus", {
    params: { pnrNumber: cleanPnr },
  });

  if (!res.data?.status || !res.data?.data) {
    throw new Error(
      res.data?.message || "PNR not found or flushed. Please verify the 10-digit number."
    );
  }

  return res.data.data;
}
