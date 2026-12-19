import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FaTrain,
  FaCalendarAlt,
  FaRoute,
  FaCouch,
  FaMapMarkerAlt,
  FaChair,
  FaRupeeSign,
  FaExchangeAlt,
  FaArrowRight,
  FaSearch,
  FaBroadcastTower,
  FaExclamationTriangle,
  FaChartBar,
  FaProjectDiagram,
  FaThLarge,
  FaTicketAlt,
  FaBan,
  FaRandom,
  FaClock,
  FaCut,
} from "react-icons/fa";
import { cachedGet, CACHE_TTL, extractTrainNumber } from "../utils/api.js";
import Footer from "../components/Footer.jsx";
import TrainSearchInput from "../components/TrainSearchInput.jsx";
import GlassSegmented from "../components/GlassSegmented.jsx";
import MyFavoritesCard from "../components/MyFavoritesCard.jsx";

const SERVICES = [
  {
    id: "live",
    title: "Live Train Status",
    desc: "Real-time location, passing station, delays & weather alerts.",
    icon: FaTrain,
    tag: "Live",
    iconBg: "from-emerald-400 to-teal-500",
    bar: "bg-emerald-500",
    barW: "w-4/5",
    ring: "hover:border-emerald-300",
  },
  {
    id: "station",
    title: "Station Board",
    desc: "LED-style arrivals, departures, platforms & full timetable.",
    icon: FaBroadcastTower,
    tag: "Live",
    iconBg: "from-cyan-400 to-sky-500",
    bar: "bg-sky-500",
    barW: "w-3/4",
    ring: "hover:border-sky-300",
  },
  {
    id: "alerts",
    title: "Live Alerts Hub",
    desc: "Cancelled, partially cancelled, diverted & rescheduled trains.",
    icon: FaExclamationTriangle,
    tag: "Live",
    iconBg: "from-rose-400 to-pink-500",
    bar: "bg-rose-500",
    barW: "w-2/3",
    ring: "hover:border-rose-300",
  },
  {
    id: "planner",
    title: "Journey Planner",
    desc: "Smart 2-train connections with risk, % chance & backup train.",
    icon: FaProjectDiagram,
    tag: "Smart",
    iconBg: "from-violet-500 to-indigo-500",
    bar: "bg-violet-500",
    barW: "w-5/6",
    ring: "hover:border-violet-300",
  },
  {
    id: "coaches",
    title: "Coach Layout",
    desc: "3D-style WAP-7 & LHB rake with interactive berth blueprints.",
    icon: FaCouch,
    tag: "Blueprint",
    iconBg: "from-amber-400 to-orange-500",
    bar: "bg-amber-500",
    barW: "w-11/12",
    ring: "hover:border-amber-300",
  },
  {
    id: "platform",
    title: "Platform Position",
    desc: "Exact platform coach halt order & loco reversal markers.",
    icon: FaMapMarkerAlt,
    tag: "Radar",
    iconBg: "from-pink-400 to-rose-500",
    bar: "bg-pink-500",
    barW: "w-3/4",
    ring: "hover:border-pink-300",
  },
  {
    id: "route",
    title: "GIS Route Map",
    desc: "Interactive GeoJSON track geometry & zoomable station pins.",
    icon: FaRoute,
    tag: "Map",
    iconBg: "from-sky-400 to-blue-500",
    bar: "bg-blue-500",
    barW: "w-5/6",
    ring: "hover:border-sky-300",
  },
  {
    id: "between",
    title: "Trains Between",
    desc: "Direct corridor search with sorting & live status badges.",
    icon: FaExchangeAlt,
    tag: "Search",
    iconBg: "from-fuchsia-400 to-purple-500",
    bar: "bg-fuchsia-500",
    barW: "w-4/5",
    ring: "hover:border-fuchsia-300",
  },
  {
    id: "schedule",
    title: "Train Schedule",
    desc: "Timetable, halt minutes, operating days & class strip.",
    icon: FaCalendarAlt,
    tag: "Timetable",
    iconBg: "from-orange-400 to-amber-500",
    bar: "bg-orange-500",
    barW: "w-4/5",
    ring: "hover:border-orange-300",
  },
  {
    id: "delay",
    title: "Delay Report",
    desc: "Historical punctuality % & station-by-station delay chart.",
    icon: FaChartBar,
    tag: "Stats",
    iconBg: "from-indigo-400 to-violet-500",
    bar: "bg-indigo-500",
    barW: "w-3/5",
    ring: "hover:border-indigo-300",
  },
  {
    id: "explore",
    title: "Train Explorer",
    desc: "Browse 26 categories — Vande Bharat, Rajdhani, EMU & more.",
    icon: FaThLarge,
    tag: "Fleet",
    iconBg: "from-purple-400 to-indigo-500",
    bar: "bg-purple-500",
    barW: "w-3/4",
    ring: "hover:border-purple-300",
  },
  {
    id: "seats",
    title: "Seat Availability",
    desc: "Live IRCTC WL confirmation % & class-wise availability.",
    icon: FaChair,
    tag: "IRCTC",
    iconBg: "from-teal-400 to-emerald-500",
    bar: "bg-teal-500",
    barW: "w-4/5",
    ring: "hover:border-teal-300",
  },
  {
    id: "fare",
    title: "Fare Calculator",
    desc: "Official IRCTC General & Tatkal itemized fare compare.",
    icon: FaRupeeSign,
    tag: "IRCTC",
    iconBg: "from-yellow-400 to-amber-500",
    bar: "bg-amber-500",
    barW: "w-4/5",
    ring: "hover:border-amber-300",
  },
  {
    id: "pnr",
    title: "PNR Status",
    desc: "10-digit booking check (uses RapidAPI PNR quota).",
    icon: FaTicketAlt,
    tag: "PNR",
    iconBg: "from-slate-500 to-slate-700",
    bar: "bg-slate-500",
    barW: "w-1/2",
    ring: "hover:border-slate-300",
  },
];

const POPULAR_TRAINS = [
  { number: "12301", name: "Howrah Rajdhani" },
  { number: "12951", name: "Mumbai Rajdhani" },
  { number: "22436", name: "Vande Bharat" },
  { number: "12002", name: "Bhopal Shatabdi" },
];

/** Rich Soft-3D Analog Clock + Live Command Status Card */
function AnalogClockCard({ excSummary }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const hours24 = now.getHours();
  const sec = now.getSeconds();
  const min = now.getMinutes() + sec / 60;
  const hr = (hours24 % 12) + min / 60;

  const greeting =
    hours24 < 5
      ? "Late Night"
      : hours24 < 12
        ? "Good Morning"
        : hours24 < 17
          ? "Good Afternoon"
          : hours24 < 21
            ? "Good Evening"
            : "Good Night";

  const dayPct = Math.round(
    ((hours24 * 3600 + now.getMinutes() * 60 + sec) / 86400) * 100
  );

  const totalAlerts =
    excSummary?.total ??
    (excSummary
      ? (excSummary.cancelled || 0) +
        (excSummary.partiallyCancelled || 0) +
        (excSummary.diverted || 0) +
        (excSummary.rescheduled || 0)
      : null);

  return (
    <div className="card-3d rounded-[28px] p-5 flex flex-col justify-between gap-4 h-full">
      {/* Top Status Bar */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="min-w-0">
          <span className="text-xs font-extrabold text-slate-900 block leading-none">
            {greeting}
          </span>
          <span className="text-[10px] font-mono text-slate-500 mt-1 block">
            IST • UTC+05:30
          </span>
        </div>
        <div className="rp-badge-live inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Live
        </div>
      </div>

      {/* Center Clock + Time */}
      <div className="flex items-center gap-4">
        <div className="rp-clock-dial relative w-[92px] h-[92px] rounded-full bg-gradient-to-br from-white to-slate-100 border border-slate-200/80 shadow-[inset_4px_4px_10px_rgba(148,163,184,0.22),inset_-4px_-4px_10px_rgba(255,255,255,0.95)] flex items-center justify-center shrink-0">
          {/* Tick marks (12/3/6/9 slightly taller, origin-center so ALL 12 sit at exact radius!) */}
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
            const isMajor = deg % 90 === 0;
            return (
              <span
                key={deg}
                className={`absolute rounded-full origin-center ${
                  isMajor
                    ? "w-[2px] h-2 bg-indigo-400/90"
                    : "w-0.5 h-1 bg-slate-400/70"
                }`}
                style={{
                  transform: `rotate(${deg}deg) translateY(-37px)`,
                }}
              />
            );
          })}
          {/* Hour hand */}
          <span
            className="rp-clock-hour absolute w-1 h-6 bg-slate-800 rounded-full origin-bottom"
            style={{
              bottom: "50%",
              transform: `rotate(${hr * 30}deg)`,
            }}
          />
          {/* Minute hand */}
          <span
            className="absolute w-0.5 h-8 bg-indigo-500 rounded-full origin-bottom"
            style={{
              bottom: "50%",
              transform: `rotate(${min * 6}deg)`,
            }}
          />
          {/* Second hand */}
          <span
            className="absolute w-[1.5px] h-[34px] bg-rose-500 rounded-full origin-bottom"
            style={{
              bottom: "50%",
              transform: `rotate(${sec * 6}deg)`,
            }}
          />
          <span className="absolute w-2.5 h-2.5 rounded-full bg-indigo-600 border-2 border-white shadow" />
        </div>

        <div className="flex-1 min-w-0">
          <p className="font-mono text-xl font-extrabold text-slate-900 tracking-tight tabular-nums whitespace-nowrap">
            {now.toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
              hour12: true,
            })}
          </p>
          <p className="text-xs font-medium text-slate-500 mt-0.5">
            {now.toLocaleDateString("en-IN", {
              weekday: "short",
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </p>

          {/* Compact Day Progress */}
          <div className="mt-2.5">
            <div className="flex items-center justify-between text-[9px] font-mono font-bold uppercase tracking-wider text-slate-500 mb-1">
              <span>Day Progress</span>
              <span>{dayPct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-sky-400 to-emerald-400 transition-[width] duration-700"
                style={{ width: `${dayPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Quick Telemetry Strip */}
      <div className="grid grid-cols-2 gap-2.5">
        <Link
          to="/alerts"
          className="group p-2.5 rounded-2xl bg-slate-50 border border-slate-200 hover:border-rose-300 transition-colors flex flex-col gap-0.5"
        >
          <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
            <FaExclamationTriangle className="w-2.5 h-2.5 text-rose-500 shrink-0" />
            Live Alerts
          </span>
          <span className="font-mono text-sm font-extrabold text-slate-900 flex items-center justify-between">
            <span>{totalAlerts ?? "—"}</span>
            <FaArrowRight className="w-2.5 h-2.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
          </span>
        </Link>

        <Link
          to="/station"
          className="group p-2.5 rounded-2xl bg-slate-50 border border-slate-200 hover:border-sky-300 transition-colors flex flex-col gap-0.5"
        >
          <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
            <FaBroadcastTower className="w-2.5 h-2.5 text-sky-500 shrink-0" />
            Station Board
          </span>
          <span className="text-xs font-extrabold text-slate-900 flex items-center justify-between mt-0.5">
            <span>Live LED</span>
            <FaArrowRight className="w-2.5 h-2.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
          </span>
        </Link>
      </div>
    </div>
  );
}

const EASE = [0.22, 1, 0.36, 1];

export default function Dashboard({ ready = true }) {
  const navigate = useNavigate();
  const [quickTrain, setQuickTrain] = useState("");
  const [quickMode, setQuickMode] = useState("live");
  const [quickError, setQuickError] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const [excSummary, setExcSummary] = useState(null);
  const [recentAlerts, setRecentAlerts] = useState([]);

  useEffect(() => {
    let mounted = true;
    // Single cached request provides both summary counts and recent alerts feed
    cachedGet("/trains/exceptions", { ttlMs: CACHE_TTL.ALERTS })
      .then((res) => {
        if (!mounted) return;
        const payload = res.data?.data;
        if (payload?.summary) setExcSummary(payload.summary);
        if (Array.isArray(payload?.trains)) {
          setRecentAlerts(payload.trains.slice(0, 5));
        }
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  const handleQuickLaunch = (e) => {
    e.preventDefault();
    const num = extractTrainNumber(quickTrain);
    if (!num) {
      setQuickError(
        quickTrain.trim()
          ? "Please select a train from the suggestions or enter a 4–5 digit train number."
          : "Please enter a train name or number (e.g. 12301) first."
      );
      setShakeKey((k) => k + 1);
      return;
    }
    setQuickError("");
    navigate(`/${quickMode}?train=${encodeURIComponent(num)}`);
  };

  return (
    <div className="flex flex-col min-h-[calc(100vh-6rem)]">
      <main className="flex-1 p-4 sm:p-6 lg:p-7 space-y-6">
        {/* Top Row: Compact Balanced 3D Hero Card + Analog Clock Card (below z-50 sticky header!) */}
        <div className="relative z-20 grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5">
          {/* Hero 3D Search Deck — NO overflow-hidden on container so dropdown NEVER clips! */}
          <motion.section
            initial={{ opacity: 0, y: 22, scale: 0.985 }}
            animate={
              ready
                ? { opacity: 1, y: 0, scale: 1 }
                : { opacity: 0, y: 22, scale: 0.985 }
            }
            transition={{ duration: 0.48, delay: 0.1, ease: EASE }}
            className="relative z-20 rounded-[28px] grad-violet p-5 sm:p-7 text-white flex flex-col justify-between gap-4"
          >
            {/* Clipped decorative wave layer */}
            <div className="absolute inset-0 overflow-hidden rounded-[28px] pointer-events-none">
              <svg
                className="absolute right-0 bottom-0 w-80 h-44 opacity-20"
                viewBox="0 0 300 160"
                fill="none"
              >
                <path
                  d="M0 130 C 60 80, 110 140, 170 70 C 220 15, 260 60, 300 25 L300 160 L0 160 Z"
                  fill="white"
                />
              </svg>
            </div>

            {/* Header Row */}
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/18 border border-white/25 text-[10px] font-mono font-bold uppercase tracking-wider mb-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-300 shrink-0" />
                  <span>Indian Railways Live Command</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                  Track every train in real time.
                </h1>
              </div>
            </div>

            {/* Mode Switcher right ABOVE the search bar so dropdown always drops cleanly downward! */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5">
              <GlassSegmented
                layoutId="dash-mode-pill"
                variant="hero"
                value={quickMode}
                onChange={setQuickMode}
                options={[
                  { value: "live", label: "Live" },
                  { value: "schedule", label: "Schedule" },
                  { value: "coaches", label: "Coaches" },
                  { value: "route", label: "Map" },
                  { value: "delay", label: "Delay" },
                ]}
              />

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-100/80 mr-1 hidden sm:inline">
                  Popular:
                </span>
                {POPULAR_TRAINS.map((tr) => (
                  <Link
                    key={tr.number}
                    to={`/${quickMode}?train=${tr.number}`}
                    className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-white/18 hover:bg-white/30 border border-white/25 text-white transition-colors"
                  >
                    {tr.number}
                  </Link>
                ))}
              </div>
            </div>

            {/* Full-Width Search Bar (Dropdown floats cleanly over KPI cards below!) */}
            <div className="relative z-40">
              <motion.form
                key={shakeKey}
                onSubmit={handleQuickLaunch}
                animate={shakeKey > 0 ? { x: [0, -7, 7, -4, 4, 0] } : undefined}
                transition={{ duration: 0.34, ease: "easeInOut" }}
                className={`rp-search-box p-1.5 rounded-2xl shadow-[0_14px_30px_-8px_rgba(30,27,75,0.4)] flex flex-col sm:flex-row items-stretch gap-2 ${
                  quickError ? "ring-2 ring-rose-300/80" : ""
                }`}
              >
                <div className="flex-1 flex items-center px-1">
                  <TrainSearchInput
                    trainNumber={quickTrain}
                    setTrainNumber={(val) => {
                      setQuickTrain(val);
                      if (quickError) setQuickError("");
                    }}
                    onSelectTrain={(t) => {
                      setQuickError("");
                      navigate(`/${quickMode}?train=${encodeURIComponent(t.number)}`);
                    }}
                    placeholder="Search train name or number (e.g. 12301, Rajdhani)..."
                  />
                </div>
                <button
                  type="submit"
                  className="h-11 px-6 rounded-xl grad-pink text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 hover:opacity-95 transition-opacity"
                >
                  <FaSearch className="w-3.5 h-3.5" />
                  <span>Track Now</span>
                </button>
              </motion.form>

              {quickError && (
                <p
                  role="alert"
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/25 border border-rose-200/45 text-white text-[11px] font-semibold"
                >
                  <FaExclamationTriangle className="w-3 h-3 text-amber-200 shrink-0" />
                  <span>{quickError}</span>
                </p>
              )}
            </div>
          </motion.section>

          {/* Right Analog Clock Widget */}
          <motion.div
            initial={{ opacity: 0, x: 20, scale: 0.98 }}
            animate={
              ready
                ? { opacity: 1, x: 0, scale: 1 }
                : { opacity: 0, x: 20, scale: 0.98 }
            }
            transition={{ duration: 0.46, delay: 0.16, ease: EASE }}
            className="h-full"
          >
            <AnalogClockCard excSummary={excSummary} />
          </motion.div>
        </div>

        {/* 4 Vibrant 3D Gradient KPI Cards */}
        <section className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: "Cancelled Today",
              val: excSummary?.cancelled ?? "—",
              sub: "Tap to inspect",
              icon: FaBan,
              cls: "grad-pink",
              to: "/alerts",
            },
            {
              label: "Partially Cancelled",
              val: excSummary?.partiallyCancelled ?? "—",
              sub: "Short origin/term",
              icon: FaCut,
              cls: "grad-violet",
              to: "/alerts",
            },
            {
              label: "Diverted Trains",
              val: excSummary?.diverted ?? "—",
              sub: "Route changes live",
              icon: FaRandom,
              cls: "grad-sky",
              to: "/alerts",
            },
            {
              label: "Rescheduled",
              val: excSummary?.rescheduled ?? "—",
              sub: "Updated departures",
              icon: FaClock,
              cls: "grad-amber",
              to: "/alerts",
            },
          ].map((kpi, idx) => {
            const Icon = kpi.icon;
            return (
              <motion.div
                key={kpi.label}
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                animate={
                  ready
                    ? { opacity: 1, y: 0, scale: 1 }
                    : { opacity: 0, y: 18, scale: 0.96 }
                }
                transition={{
                  duration: 0.42,
                  delay: 0.2 + idx * 0.055,
                  ease: EASE,
                }}
              >
                <Link
                  to={kpi.to}
                  className={`block relative overflow-hidden rounded-3xl p-5 text-white transition-transform duration-150 hover:-translate-y-1 ${kpi.cls}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold text-white/85 block">
                        {kpi.label}
                      </span>
                      <span className="font-mono text-3xl font-extrabold tracking-tight block mt-1">
                        {kpi.val}
                      </span>
                      <span className="text-[11px] text-white/75 mt-1 block">
                        {kpi.sub}
                      </span>
                    </div>
                    <div className="w-10 h-10 rounded-2xl bg-white/22 border border-white/25 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-white" />
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </section>

        {/* Pinned Trains & Stations (Zero API Quota) */}
        <MyFavoritesCard />

        {/* Bottom Split: All 14 Module Cards (Image 6) + Live Activity Feed (Image 1) */}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5 items-start">
          {/* 3D Pastel Module Grid */}
          <section>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
              transition={{ duration: 0.36, delay: 0.32, ease: EASE }}
              className="flex items-center justify-between mb-3.5 px-1"
            >
              <h2 className="text-base font-extrabold text-slate-900">
                All Railway Modules
              </h2>
              <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100">
                {SERVICES.length} tools
              </span>
            </motion.div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {SERVICES.map((s, idx) => {
                const Icon = s.icon;
                return (
                  <motion.div
                    key={s.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={
                      ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }
                    }
                    transition={{
                      duration: 0.36,
                      delay: 0.34 + idx * 0.032,
                      ease: EASE,
                    }}
                  >
                    <Link
                      to={`/${s.id}`}
                      className={`h-full group card-3d card-3d-hover rounded-3xl p-4 sm:p-5 flex flex-col justify-between ${s.ring}`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div
                            className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${s.iconBg} icon-3d flex items-center justify-center text-white text-base icon-float`}
                          >
                            <Icon />
                          </div>
                          <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            {s.tag}
                          </span>
                        </div>

                        <h3 className="text-[15px] font-extrabold text-slate-900 group-hover:text-indigo-700 transition-colors">
                          {s.title}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                          {s.desc}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                        <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div className={`h-full rounded-full ${s.bar} ${s.barW}`} />
                        </div>
                        <FaArrowRight className="w-3 h-3 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </section>

          {/* Right Live Disruption Feed (Image 1 Activity List style!) */}
          <motion.aside
            initial={{ opacity: 0, x: 18 }}
            animate={ready ? { opacity: 1, x: 0 } : { opacity: 0, x: 18 }}
            transition={{ duration: 0.45, delay: 0.32, ease: EASE }}
            className="card-3d rounded-3xl p-5 sticky top-20"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-extrabold text-slate-900">
                Live Exceptions Feed
              </h3>
              <Link
                to="/alerts"
                className="text-[11px] font-bold text-indigo-600 hover:underline"
              >
                View all
              </Link>
            </div>

            {recentAlerts.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                Loading live rail alerts...
              </p>
            ) : (
              <div className="space-y-3.5">
                {recentAlerts.map((a, idx) => {
                  const isCancel = a.primaryType === "CANCELLED";
                  const isDivert = a.primaryType === "DIVERTED";
                  const dotCls = isCancel
                    ? "from-rose-400 to-pink-500"
                    : isDivert
                      ? "from-purple-400 to-indigo-500"
                      : "from-amber-400 to-orange-500";
                  return (
                    <Link
                      key={`${a.trainNumber}-${idx}`}
                      to={`/live?train=${a.trainNumber}`}
                      className="flex items-start gap-3 p-2.5 rounded-2xl hover:bg-slate-50 transition-colors group"
                    >
                      <div
                        className={`w-8 h-8 rounded-xl bg-gradient-to-br ${dotCls} icon-3d flex items-center justify-center text-white text-xs shrink-0`}
                      >
                        {isCancel ? <FaBan /> : isDivert ? <FaRandom /> : <FaExclamationTriangle />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-900 truncate group-hover:text-indigo-700">
                          #{a.trainNumber} {a.trainName}
                        </p>
                        <p className="text-[10px] font-mono text-slate-500 mt-0.5">
                          {a.sourceStationCode} → {a.destinationStationCode} •{" "}
                          <span className="font-bold">
                            {a.primaryType?.replace("_", " ")}
                          </span>
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </motion.aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
