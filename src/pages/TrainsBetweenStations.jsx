import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaTrain,
  FaSearch,
  FaCalendarAlt,
  FaArrowRight,
  FaFilter,
  FaExchangeAlt,
  FaCompass,
  FaLayerGroup,
  FaExclamationTriangle,
  FaCouch,
  FaRoute,
} from "react-icons/fa";
import fetchApi, {
  getStationsLookup,
  parseApiError,
  formatTime12,
  formatDuration,
} from "../utils/api.js";
import AppHeader from "../components/AppHeader.jsx";
import Loading from "../components/Loading.jsx";
import Footer from "../components/Footer.jsx";
import ErrorDisplay from "../components/ErrorDisplay.jsx";
import StationSearchInput from "../components/StationSearchInput.jsx";
import SearchEmptyState from "../components/SearchEmptyState.jsx";

const TRAIN_TYPES = [
  { code: "", name: "All Types" },
  { code: "vande-bharat", name: "Vande Bharat" },
  { code: "rajdhani", name: "Rajdhani" },
  { code: "shatabdi", name: "Shatabdi" },
  { code: "duronto", name: "Duronto" },
  { code: "garib-rath", name: "Garib Rath" },
  { code: "superfast", name: "Superfast" },
  { code: "express", name: "Express" },
  { code: "passenger", name: "Passenger" },
  { code: "local", name: "Local / EMU / MEMU" },
  { code: "special", name: "Special" },
];

const CATEGORIES = [
  { code: "", name: "All Categories" },
  { code: "Premium", name: "Premium" },
  { code: "Superfast", name: "Superfast" },
  { code: "Express", name: "Express" },
  { code: "Passenger", name: "Passenger" },
  { code: "Suburban", name: "Suburban" },
  { code: "Special", name: "Special" },
];

const POPULAR_ROUTES = [
  { from: "HWH", fromLabel: "Howrah Jn (HWH)", to: "NDLS", toLabel: "New Delhi (NDLS)" },
  { from: "NDLS", fromLabel: "New Delhi (NDLS)", to: "MMCT", toLabel: "Mumbai Central (MMCT)" },
  { from: "MCA", fromLabel: "Mecheda (MCA)", to: "HWH", toLabel: "Howrah Jn (HWH)" },
  { from: "MAS", fromLabel: "Mgr Chennai Ctr (MAS)", to: "SBC", toLabel: "Ksr Bengaluru (SBC)" },
];

const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

const timeToMinutes = (str = "") => {
  const m = String(str).match(/(\d{1,2}):(\d{2})/);
  if (!m) return 9999;
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
};

export default function TrainsBetweenStations() {
  const [stationsList, setStationsList] = useState([]);
  const [loadingStations, setLoadingStations] = useState(true);

  const [fromCode, setFromCode] = useState("NDLS");
  const [fromDisplay, setFromDisplay] = useState("New Delhi (NDLS)");
  const [toCode, setToCode] = useState("HWH");
  const [toDisplay, setToDisplay] = useState("Howrah Jn (HWH)");

  const [journeyDate, setJourneyDate] = useState(() =>
    new Date().toISOString().split("T")[0]
  );
  const [trainType, setTrainType] = useState("");
  const [trainCategory, setTrainCategory] = useState("");
  const [byCity, setByCity] = useState(false);
  const [sortBy, setSortBy] = useState("departure");

  const [trainsData, setTrainsData] = useState(null);
  const [error, setError] = useState("");
  const [loadingTrains, setLoadingTrains] = useState(false);

  // Cached stations lookup (properly normalizes object OR array tuples!)
  useEffect(() => {
    let mounted = true;
    getStationsLookup()
      .then((list) => {
        if (mounted) setStationsList(list);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoadingStations(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSwap = () => {
    setFromCode(toCode);
    setFromDisplay(toDisplay);
    setToCode(fromCode);
    setToDisplay(fromDisplay);
  };

  const runSearch = async (sourceOverride, targetOverride) => {
    const source = (sourceOverride ?? fromCode).trim().toUpperCase();
    const target = (targetOverride ?? toCode).trim().toUpperCase();

    if (!source || !target) {
      setError("Please select valid source and destination stations from the suggestions.");
      return;
    }
    if (source === target) {
      setError("Source and destination stations cannot be the same.");
      return;
    }

    setLoadingTrains(true);
    setError("");
    setTrainsData(null);

    try {
      const params = new URLSearchParams({
        date: journeyDate,
        ...(trainType && { type: trainType }),
        ...(trainCategory && { category: trainCategory }),
        byCity: String(byCity),
        live: "true",
      });

      const response = await fetchApi.get(
        `/trains/between/${encodeURIComponent(source)}/${encodeURIComponent(target)}?${params}`
      );
      setTrainsData(response.data?.data || response.data);
    } catch (err) {
      const parsed = parseApiError(
        err,
        "No direct trains found between these stations."
      );
      setError(parsed.message);
    } finally {
      setLoadingTrains(false);
    }
  };

  const sortedTrains = useMemo(() => {
    const list = [...(trainsData?.trains || [])];
    if (sortBy === "duration") {
      list.sort((a, b) => (a.duration || 99999) - (b.duration || 99999));
    } else if (sortBy === "distance") {
      list.sort((a, b) => (a.distance || 99999) - (b.distance || 99999));
    } else {
      list.sort(
        (a, b) =>
          timeToMinutes(a.from?.departure) - timeToMinutes(b.from?.departure)
      );
    }
    return list;
  }, [trainsData, sortBy]);

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 flex flex-col">
      <div className="fixed inset-0 z-0 pointer-events-none rail-grid-bg opacity-70" />
      <AppHeader />

      <main className="relative z-10 flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-8 w-full">
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-fuchsia-500/10 border border-fuchsia-500/25 text-fuchsia-400 text-[10px] font-mono font-bold uppercase tracking-wider mb-2">
            <FaCompass className="w-2.5 h-2.5" />
            Corridor Search
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Trains Between Stations
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Find express, superfast, Vande Bharat, Rajdhani &amp; local EMU trains between any two stations.
          </p>
        </div>

        {/* Search Control Deck */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch();
          }}
          className="mb-6 p-5 rounded-2xl bg-[#0d1320]/95 border border-slate-700/80 shadow-xl space-y-4"
        >
          {/* Fixed Tailwind v4 grid syntax: underscores instead of commas! */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-3 items-center">
            <StationSearchInput
              stations={stationsList}
              loading={loadingStations}
              label="From Station"
              code={fromCode}
              displayValue={fromDisplay}
              accent="emerald"
              placeholder="Search departure station..."
              onSelectStation={(code, label) => {
                setFromCode(code);
                setFromDisplay(label);
              }}
            />

            <div className="flex justify-center">
              <motion.button
                type="button"
                whileHover={{ rotate: 180 }}
                whileTap={{ scale: 0.92 }}
                transition={{ duration: 0.25 }}
                onClick={handleSwap}
                className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
                title="Swap stations"
              >
                <FaExchangeAlt className="w-3.5 h-3.5" />
              </motion.button>
            </div>

            <StationSearchInput
              stations={stationsList}
              loading={loadingStations}
              label="To Station"
              code={toCode}
              displayValue={toDisplay}
              accent="cyan"
              placeholder="Search destination station..."
              onSelectStation={(code, label) => {
                setToCode(code);
                setToDisplay(label);
              }}
            />
          </div>

          {/* Popular Routes */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mr-1">
              Popular:
            </span>
            {POPULAR_ROUTES.map((r) => (
              <button
                key={`${r.from}-${r.to}`}
                type="button"
                onClick={() => {
                  setFromCode(r.from);
                  setFromDisplay(r.fromLabel);
                  setToCode(r.to);
                  setToDisplay(r.toLabel);
                  runSearch(r.from, r.to);
                }}
                className="font-mono text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-fuchsia-300 transition-colors cursor-pointer"
              >
                {r.from} → {r.to}
              </button>
            ))}
          </div>

          {/* Filters Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-800">
            <div>
              <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-1">
                <FaCalendarAlt className="text-amber-400" /> Journey Date
              </label>
              <input
                type="date"
                value={journeyDate}
                onChange={(e) => setJourneyDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500/50"
              />
            </div>

            <div>
              <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-1">
                <FaFilter className="text-fuchsia-400" /> Train Type
              </label>
              <select
                value={trainType}
                onChange={(e) => setTrainType(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-white cursor-pointer focus:outline-none focus:border-fuchsia-500/50"
              >
                {TRAIN_TYPES.map((t) => (
                  <option key={t.code || "all"} value={t.code}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-1">
                <FaLayerGroup className="text-sky-400" /> Category
              </label>
              <select
                value={trainCategory}
                onChange={(e) => setTrainCategory(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-white cursor-pointer focus:outline-none focus:border-sky-500/50"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.code || "all"} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={byCity}
                onChange={(e) => setByCity(e.target.checked)}
                className="accent-fuchsia-500 w-3.5 h-3.5 cursor-pointer"
              />
              <span>Include all metro city stations (byCity)</span>
            </label>

            <button
              type="submit"
              disabled={loadingTrains}
              className="h-11 px-7 rounded-xl bg-gradient-to-r from-fuchsia-500 to-rose-500 hover:from-fuchsia-400 hover:to-rose-400 disabled:opacity-50 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <FaSearch className="w-3.5 h-3.5" />
              <span>Find Trains</span>
            </button>
          </div>
        </form>

        {loadingTrains && <Loading message="Searching rail corridor..." />}

        {error && !loadingTrains && (
          <ErrorDisplay
            title="Search Error"
            message={error}
            onRetry={() => runSearch()}
          />
        )}

        {!trainsData && !loadingTrains && !error && (
          <SearchEmptyState
            icon={FaCompass}
            title="Discover direct trains between any two stations"
            subtitle="Choose a popular rail corridor below or pick your origin & destination above with type and category filters."
            accentClass="from-fuchsia-400 to-purple-500"
            suggestions={[
              { key: "HWH-NDLS", badge: "HWH → NDLS", from: "HWH", fromLabel: "Howrah Jn (HWH)", to: "NDLS", toLabel: "New Delhi (NDLS)", name: "Howrah to New Delhi", meta: "Rajdhani, Poorva, Netaji & more" },
              { key: "NDLS-MMCT", badge: "NDLS → MMCT", from: "NDLS", fromLabel: "New Delhi (NDLS)", to: "MMCT", toLabel: "Mumbai Central (MMCT)", name: "New Delhi to Mumbai Central", meta: "Tejas Rajdhani, August Kranti" },
              { key: "MCA-HWH", badge: "MCA → HWH", from: "MCA", fromLabel: "Mecheda (MCA)", to: "HWH", toLabel: "Howrah Jn (HWH)", name: "Mecheda to Howrah Jn", meta: "Local EMUs & daily commuters" },
              { key: "MAS-SBC", badge: "MAS → SBC", from: "MAS", fromLabel: "MGR Chennai Ctr (MAS)", to: "SBC", toLabel: "KSR Bengaluru (SBC)", name: "Chennai to Bengaluru", meta: "Vande Bharat, Shatabdi, Lalbagh" },
              { key: "HWH-SBC", badge: "HWH → SBC", from: "HWH", fromLabel: "Howrah Jn (HWH)", to: "SBC", toLabel: "KSR Bengaluru (SBC)", name: "Howrah to Bengaluru", meta: "Duronto & Superfast corridor" },
              { key: "NDLS-VNS", badge: "NDLS → VNS", from: "NDLS", fromLabel: "New Delhi (NDLS)", to: "VNS", toLabel: "Varanasi Jn (VNS)", name: "New Delhi to Varanasi", meta: "Vande Bharat, Shiv Ganga, Kashi" },
            ]}
            onSelectSuggestion={(item) => {
              setFromCode(item.from);
              setFromDisplay(item.fromLabel);
              setToCode(item.to);
              setToDisplay(item.toLabel);
              runSearch(item.from, item.to);
            }}
          />
        )}

        <AnimatePresence>
          {trainsData && !loadingTrains && !error && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-4"
            >
              {/* Summary + Sort Bar */}
              <div className="rounded-2xl border border-slate-800/90 bg-[#0b101b]/95 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-extrabold text-white">
                      {trainsData.from?.name || fromCode}
                    </h2>
                    <FaArrowRight className="w-3 h-3 text-fuchsia-400" />
                    <h2 className="text-lg font-extrabold text-white">
                      {trainsData.to?.name || toCode}
                    </h2>
                  </div>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    {sortedTrains.length} trains found • {journeyDate}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 self-start sm:self-auto">
                  {[
                    { id: "departure", label: "Earliest" },
                    { id: "duration", label: "Fastest" },
                    { id: "distance", label: "Shortest" },
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSortBy(s.id)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        sortBy === s.id
                          ? "bg-slate-800 text-white"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Train Cards */}
              {sortedTrains.length === 0 ? (
                <ErrorDisplay
                  title="No Direct Trains Found"
                  message="Try toggling 'Include all metro city stations' or clearing train type filters."
                  variant="info"
                  showRetry={false}
                />
              ) : (
                <div className="space-y-3">
                  {sortedTrains.map((item, idx) => {
                    const tr = item.train || {};
                    const fromInfo = item.from || {};
                    const toInfo = item.to || {};
                    const live = item.live || {};
                    const runDays = new Set(
                      (tr.runDays || []).map((d) => String(d).toLowerCase())
                    );

                    return (
                      <motion.div
                        key={`${tr.number}-${idx}`}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(idx * 0.02, 0.3) }}
                        className="rounded-2xl border border-slate-800/90 bg-[#0b101b]/95 hover:border-slate-700 p-4 sm:p-5 transition-colors shadow-lg space-y-4"
                      >
                        {/* Top Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-fuchsia-500/10 border border-fuchsia-500/25 flex items-center justify-center text-fuchsia-400 shrink-0">
                              <FaTrain className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="text-base font-extrabold text-white truncate">
                                  {tr.name}
                                </h3>
                                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-fuchsia-500/12 border border-fuchsia-500/30 text-fuchsia-300">
                                  #{tr.number}
                                </span>
                                {tr.type && (
                                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">
                                    {tr.type}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Live status badge */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            {live.delayMinutes > 0 && (
                              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 text-rose-300">
                                <FaExclamationTriangle className="w-2.5 h-2.5" />
                                +{live.delayMinutes}m late
                              </span>
                            )}
                            {live.type && live.type !== "not-running" && !live.delayMinutes && (
                              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/12 border border-emerald-500/30 text-emerald-300 capitalize">
                                {live.type}
                              </span>
                            )}
                            {live.type === "not-running" && (
                              <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-500">
                                Scheduled
                              </span>
                            )}
                            {live.platform && (
                              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/12 border border-amber-500/30 text-amber-300">
                                PF {live.platform}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Departure → Duration → Arrival */}
                        <div className="grid grid-cols-3 items-center gap-3">
                          <div>
                            <p className="font-mono text-lg sm:text-xl font-extrabold text-white leading-none">
                              {formatTime12(fromInfo.departure)}
                            </p>
                            <p className="text-xs font-semibold text-emerald-400 mt-1">
                              {fromInfo.code}{" "}
                              <span className="text-slate-500 font-normal">
                                • Day {fromInfo.day || 1}
                              </span>
                            </p>
                          </div>

                          <div className="text-center">
                            <span className="font-mono text-xs font-bold text-slate-200">
                              {formatDuration(item.duration)}
                            </span>
                            <div className="w-full h-0.5 bg-slate-700/80 relative my-1.5">
                              <span className="absolute -left-1 -top-1 w-2 h-2 rounded-full bg-emerald-400" />
                              <span className="absolute -right-1 -top-1 w-2 h-2 rounded-full bg-sky-400" />
                            </div>
                            <span className="font-mono text-[10px] text-slate-400">
                              {item.distance} km • {item.totalHaltsBetween ?? 0} halts
                            </span>
                          </div>

                          <div className="text-right">
                            <p className="font-mono text-lg sm:text-xl font-extrabold text-white leading-none">
                              {formatTime12(toInfo.arrival)}
                            </p>
                            <p className="text-xs font-semibold text-sky-400 mt-1">
                              {toInfo.code}{" "}
                              <span className="text-slate-500 font-normal">
                                • Day {toInfo.day || 1}
                              </span>
                            </p>
                          </div>
                        </div>

                        {/* Footer: Run Days + Quick Actions */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-800/70">
                          <div className="flex items-center gap-1">
                            {DAY_KEYS.map((d) => (
                              <span
                                key={d}
                                className={`font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                                  runDays.has(d)
                                    ? "bg-emerald-500/12 border-emerald-500/30 text-emerald-300"
                                    : "bg-slate-950 border-slate-800/80 text-slate-600"
                                }`}
                              >
                                {d.charAt(0)}
                              </span>
                            ))}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <Link
                              to={`/live?train=${tr.number}`}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-300 transition-colors"
                            >
                              <FaTrain className="w-2.5 h-2.5" /> Live
                            </Link>
                            <Link
                              to={`/schedule?train=${tr.number}`}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/25 text-orange-300 transition-colors"
                            >
                              Schedule
                            </Link>
                            <Link
                              to={`/coaches?train=${tr.number}`}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-amber-300 transition-colors"
                            >
                              <FaCouch className="w-2.5 h-2.5" /> Coaches
                            </Link>
                            <Link
                              to={`/route?train=${tr.number}`}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/25 text-sky-300 transition-colors"
                            >
                              <FaRoute className="w-2.5 h-2.5" /> Map
                            </Link>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
}
