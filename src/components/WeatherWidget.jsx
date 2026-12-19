import { useEffect, useState } from "react";
import {
  FaSun,
  FaCloud,
  FaCloudRain,
  FaSmog,
  FaSnowflake,
  FaBolt,
  FaWind,
  FaEye,
  FaTint,
  FaExclamationTriangle,
} from "react-icons/fa";
import { fetchStationWeather } from "../utils/weatherApi.js";

const ICON_MAP = {
  clear: { Icon: FaSun, bg: "from-amber-400 to-orange-400" },
  cloud: { Icon: FaCloud, bg: "from-slate-400 to-slate-500" },
  fog: { Icon: FaSmog, bg: "from-amber-400 to-yellow-500" },
  rain: { Icon: FaCloudRain, bg: "from-sky-400 to-blue-500" },
  snow: { Icon: FaSnowflake, bg: "from-cyan-400 to-sky-500" },
  storm: { Icon: FaBolt, bg: "from-violet-500 to-indigo-600" },
};

const RISK_STYLE = {
  high: "bg-rose-50 border-rose-200 text-rose-700",
  medium: "bg-amber-50 border-amber-200 text-amber-700",
  low: "bg-sky-50 border-sky-200 text-sky-700",
  clear: "bg-emerald-50 border-emerald-200 text-emerald-700",
};

export default function WeatherWidget({ stationLabel, lat, lng, compact = false }) {
  const [weather, setWeather] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (lat == null || lng == null) return;
    let active = true;
    fetchStationWeather(lat, lng)
      .then((info) => {
        if (active) {
          setWeather(info);
          setFailed(false);
        }
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [lat, lng]);

  if (lat == null || lng == null || failed || !weather) return null;

  const { Icon, bg } = ICON_MAP[weather.condition.kind] || ICON_MAP.cloud;
  const riskCls = RISK_STYLE[weather.fogRisk.level] || RISK_STYLE.clear;
  const showAlert = weather.fogRisk.level === "high" || weather.fogRisk.level === "medium";

  if (compact) {
    return (
      <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 shadow-sm text-xs">
        <span className={`w-6 h-6 rounded-full bg-gradient-to-br ${bg} flex items-center justify-center shrink-0`}>
          <Icon className="w-3 h-3 rp-keep-white text-white" />
        </span>
        <span className="font-mono font-bold text-slate-900">{weather.tempC}°C</span>
        <span className="text-slate-500 hidden sm:inline">{weather.condition.label}</span>
        {weather.visibilityKm != null && (
          <span className="font-mono text-[11px] text-slate-500 inline-flex items-center gap-1">
            <FaEye className="w-2.5 h-2.5 text-sky-500" /> {weather.visibilityKm} km
          </span>
        )}
        {showAlert && (
          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${riskCls}`}>
            <FaExclamationTriangle className="w-2.5 h-2.5" />
            {weather.fogRisk.label}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="card-3d rounded-2xl p-4 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${bg} icon-3d flex items-center justify-center shrink-0`}>
            <Icon className="w-4 h-4 rp-keep-white text-white" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block truncate">
              {stationLabel}
            </span>
            <p className="text-sm font-extrabold text-slate-900 leading-tight">
              <span className="font-mono">{weather.tempC}°C</span>{" "}
              <span className="text-xs font-medium text-slate-500">
                • {weather.condition.label}
              </span>
            </p>
          </div>
        </div>

        <span className={`shrink-0 text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border ${riskCls}`}>
          {weather.fogRisk.level === "high"
            ? "FOG ALERT"
            : weather.fogRisk.level === "medium"
              ? "CAUTION"
              : "CLEAR"}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-500">
        {weather.visibilityKm != null && (
          <span className="inline-flex items-center gap-1">
            <FaEye className="w-2.5 h-2.5 text-sky-500" />
            Vis {weather.visibilityKm} km
          </span>
        )}
        <span className="inline-flex items-center gap-1">
          <FaTint className="w-2.5 h-2.5 text-cyan-500" />
          {weather.humidity}%
        </span>
        <span className="inline-flex items-center gap-1">
          <FaWind className="w-2.5 h-2.5 text-slate-400" />
          {weather.windKmh} km/h
        </span>
        {weather.rainMm > 0 && (
          <span className="text-sky-600 font-bold">Rain {weather.rainMm} mm</span>
        )}
      </div>

      {showAlert && (
        <p className="text-[11px] text-amber-700 flex items-center gap-1.5 font-semibold">
          <FaExclamationTriangle className="w-3 h-3 shrink-0" />
          <span>{weather.fogRisk.label}</span>
        </p>
      )}
    </div>
  );
}
