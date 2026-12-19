import axios from "axios";

const weatherCache = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

const WEATHER_CODES = {
  0: { label: "Clear Sky", kind: "clear" },
  1: { label: "Mainly Clear", kind: "clear" },
  2: { label: "Partly Cloudy", kind: "cloud" },
  3: { label: "Overcast", kind: "cloud" },
  45: { label: "Fog", kind: "fog" },
  48: { label: "Dense Rime Fog", kind: "fog" },
  51: { label: "Light Drizzle", kind: "rain" },
  53: { label: "Drizzle", kind: "rain" },
  55: { label: "Heavy Drizzle", kind: "rain" },
  61: { label: "Light Rain", kind: "rain" },
  63: { label: "Moderate Rain", kind: "rain" },
  65: { label: "Heavy Rain", kind: "rain" },
  71: { label: "Light Snow", kind: "snow" },
  73: { label: "Snowfall", kind: "snow" },
  75: { label: "Heavy Snow", kind: "snow" },
  80: { label: "Rain Showers", kind: "rain" },
  81: { label: "Heavy Showers", kind: "rain" },
  82: { label: "Violent Showers", kind: "rain" },
  95: { label: "Thunderstorm", kind: "storm" },
  96: { label: "Thunderstorm + Hail", kind: "storm" },
  99: { label: "Severe Thunderstorm", kind: "storm" },
};

export function describeWeatherCode(code) {
  return WEATHER_CODES[code] || { label: "Fair", kind: "cloud" };
}

/**
 * Assess rail delay risk from visibility (meters), weather code, and precipitation
 */
export function assessFogRisk(current) {
  if (!current) return { level: "none", label: "" };
  const vis = Number(current.visibility ?? 10000);
  const code = Number(current.weather_code ?? 0);
  const rain = Number(current.precipitation ?? 0);

  if (vis < 1000 || code === 48) {
    return { level: "high", label: "Dense Fog • High Delay Risk" };
  }
  if (vis < 2500 || code === 45) {
    return { level: "medium", label: "Fog / Low Visibility" };
  }
  if (rain >= 5 || code >= 95) {
    return { level: "medium", label: "Heavy Rain / Storm Risk" };
  }
  if (vis < 5000) {
    return { level: "low", label: "Haze / Reduced Visibility" };
  }
  return { level: "clear", label: "Good Visibility" };
}

/**
 * Fetch live weather from Open-Meteo (100% free, NO API key needed)
 */
export async function fetchStationWeather(lat, lng) {
  if (lat == null || lng == null || isNaN(lat) || isNaN(lng)) return null;

  const key = `${Number(lat).toFixed(2)},${Number(lng).toFixed(2)}`;
  const cached = weatherCache.get(key);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.data;
  }

  const res = await axios.get("https://api.open-meteo.com/v1/forecast", {
    timeout: 8000,
    params: {
      latitude: Number(lat).toFixed(4),
      longitude: Number(lng).toFixed(4),
      current:
        "temperature_2m,relative_humidity_2m,weather_code,visibility,wind_speed_10m,precipitation",
      timezone: "auto",
    },
  });

  const current = res.data?.current;
  if (!current) return null;

  const info = {
    tempC: Math.round(current.temperature_2m),
    humidity: Math.round(current.relative_humidity_2m ?? 0),
    windKmh: Math.round(current.wind_speed_10m ?? 0),
    rainMm: Number(current.precipitation ?? 0),
    visibilityKm:
      current.visibility != null
        ? Number((current.visibility / 1000).toFixed(1))
        : null,
    code: current.weather_code,
    condition: describeWeatherCode(current.weather_code),
    fogRisk: assessFogRisk(current),
    raw: current,
  };

  weatherCache.set(key, { ts: Date.now(), data: info });
  return info;
}
