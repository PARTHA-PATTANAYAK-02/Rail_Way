import { useState, useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FaThLarge,
  FaTrain,
  FaSearch,
  FaArrowRight,
  FaCalendarAlt,
  FaCouch,
} from "react-icons/fa";
import { cachedGet, CACHE_TTL, parseApiError } from "../utils/api.js";
import { getCategoryPhoto, FALLBACK_TRAIN_TYPES } from "../utils/trainPhotos.js";
import AppHeader from "../components/AppHeader.jsx";
import Footer from "../components/Footer.jsx";
import Loading from "../components/Loading.jsx";
import ErrorDisplay from "../components/ErrorDisplay.jsx";

export default function TrainExplorer() {
  const [types, setTypes] = useState([]);
  const [usingFallback, setUsingFallback] = useState(false);
  const [loadingTypes, setLoadingTypes] = useState(true);
  const [selectedType, setSelectedType] = useState("");
  const [trains, setTrains] = useState([]);
  const [loadingTrains, setLoadingTrains] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(50);
  const resultsRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    cachedGet("/lookup/trains/types", { ttlMs: CACHE_TTL.LOOKUP })
      .then((res) => {
        if (!mounted) return;
        const list = res.data?.data || [];
        if (list.length > 0) {
          setTypes(list);
          setUsingFallback(false);
        } else {
          setTypes(FALLBACK_TRAIN_TYPES);
          setUsingFallback(true);
        }
      })
      .catch(() => {
        if (!mounted) return;
        // Keep all 26 category photo cards visible using the last-known snapshot
        setTypes(FALLBACK_TRAIN_TYPES);
        setUsingFallback(true);
      })
      .finally(() => {
        if (mounted) setLoadingTypes(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSelectType = async (typeName) => {
    setSelectedType(typeName);
    setTrains([]);
    setQuery("");
    setLimit(50);
    setError("");
    setLoadingTrains(true);
    requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    try {
      const res = await cachedGet(
        `/lookup/trains/filter?type=${encodeURIComponent(typeName)}`,
        { ttlMs: CACHE_TTL.STATIC }
      );
      setTrains(res.data?.data || []);
    } catch (err) {
      setError(parseApiError(err, "Unable to load trains for this category.").message);
    } finally {
      setLoadingTrains(false);
    }
  };

  const filteredTrains = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return trains;
    return trains.filter(
      (t) =>
        String(t.train_number || "").includes(q) ||
        String(t.train_name || "").toLowerCase().includes(q) ||
        String(t.source_station_code || "").toLowerCase().includes(q) ||
        String(t.destination_station_code || "").toLowerCase().includes(q)
    );
  }, [trains, query]);

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 flex flex-col">
      <div className="fixed inset-0 z-0 pointer-events-none rail-grid-bg opacity-70" />
      <AppHeader />

      <main className="relative z-10 flex-1 max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full">
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-400 text-[10px] font-mono font-bold uppercase tracking-wider mb-2">
            <FaThLarge className="w-2.5 h-2.5" />
            Indian Railways Fleet Directory
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Train Categories Explorer
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Browse all {types.length || 26} train types — Vande Bharat, Rajdhani, Shatabdi, Duronto, MEMU, EMU &amp; more.
          </p>
          {usingFallback && (
            <div className="mt-2.5 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/12 border border-amber-400/35 text-amber-300 text-[11px] font-mono">
              Showing saved category snapshot (live API quota limit or offline)
            </div>
          )}
        </div>

        {loadingTypes && <Loading message="Loading train categories..." />}
        {error && !loadingTypes && !loadingTrains && (
          <ErrorDisplay title="Explorer Error" message={error} showRetry={false} />
        )}

        {/* Categories Grid */}
        {!loadingTypes && types.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 mb-8">
            {types.map((t) => {
              const active = selectedType === t.type;
              const photo = getCategoryPhoto(t.type);
              return (
                <button
                  key={t.type}
                  type="button"
                  onClick={() => handleSelectType(t.type)}
                  className={`group text-left rounded-2xl border overflow-hidden flex flex-col transition-all cursor-pointer ${
                    active
                      ? "bg-indigo-500/18 border-indigo-400/80 ring-2 ring-indigo-500/40 shadow-lg shadow-indigo-500/15"
                      : "bg-[#0b101b]/95 border-slate-800 hover:border-indigo-400/50 hover:shadow-md text-slate-200"
                  }`}
                >
                  <div className="relative h-28 sm:h-32 w-full overflow-hidden bg-slate-900 rp-keep-dark">
                    <img
                      src={photo}
                      alt={t.type}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300 ease-out"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
                    {active && (
                      <span className="absolute top-2.5 left-2.5 text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/95 text-white rp-keep-white shadow-sm">
                        Selected
                      </span>
                    )}
                    <span
                      className={`absolute bottom-2.5 left-2.5 inline-flex items-baseline gap-1 font-mono px-2.5 py-1 rounded-xl border shadow-lg transition-all ${
                        active
                          ? "bg-gradient-to-r from-indigo-500 to-violet-500 border-indigo-200/70 text-white rp-keep-white shadow-indigo-950/60"
                          : "bg-slate-950/85 border-amber-300/65 shadow-black/60"
                      }`}
                    >
                      <span
                        className="text-sm sm:text-base font-black leading-none tracking-tight rp-keep-white"
                        style={{ color: active ? "#ffffff" : "#fcd34d" }}
                      >
                        {Number(t.count || 0).toLocaleString("en-IN")}
                      </span>
                      <span
                        className="text-[9px] font-bold uppercase tracking-wider leading-none rp-keep-white"
                        style={{ color: active ? "#e0e7ff" : "#fde68a" }}
                      >
                        trains
                      </span>
                    </span>
                  </div>
                  <div className="p-3 flex items-center justify-between gap-2 flex-1">
                    <span
                      className={`text-xs sm:text-[13px] font-bold leading-snug line-clamp-2 ${
                        active ? "text-indigo-300" : "text-white"
                      }`}
                      title={t.type}
                    >
                      {t.type}
                    </span>
                    <FaArrowRight
                      className={`w-3 h-3 shrink-0 transition-all ${
                        active
                          ? "text-indigo-300 translate-x-0.5"
                          : "text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-0.5"
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Selected Category Trains */}
        {selectedType && (
          <div ref={resultsRef} className="space-y-4 scroll-mt-24">
            <div className="relative rounded-3xl overflow-hidden border border-slate-800 bg-slate-950 rp-keep-dark shadow-xl">
              <img
                src={getCategoryPhoto(selectedType)}
                alt={selectedType}
                className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-slate-950/72 to-slate-950/45" />
              <div className="relative z-10 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-300 rp-keep-white bg-indigo-500/25 border border-indigo-400/35 px-2.5 py-0.5 rounded-full mb-2">
                    Selected Category
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white rp-keep-white tracking-tight">
                    {selectedType}
                  </h2>
                  <div className="mt-2 inline-flex items-baseline gap-1.5 font-mono px-3 py-1 rounded-xl bg-slate-950/80 border border-amber-300/60 shadow-md">
                    <span
                      className="text-base sm:text-lg font-black leading-none rp-keep-white"
                      style={{ color: "#fcd34d" }}
                    >
                      {filteredTrains.length.toLocaleString("en-IN")}
                    </span>
                    <span
                      className="text-[10px] font-bold uppercase tracking-wider leading-none rp-keep-white"
                      style={{ color: "#fde68a" }}
                    >
                      trains found
                    </span>
                  </div>
                </div>

                <div className="relative flex items-center bg-slate-950/70 border border-white/20 rounded-xl px-3.5 py-2.5 sm:w-80">
                  <FaSearch className="w-3 h-3 text-slate-300 rp-keep-white mr-2 shrink-0" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setLimit(50);
                    }}
                    placeholder="Search train or station code..."
                    className="bg-transparent text-xs text-white rp-keep-white placeholder-slate-300/70 focus:outline-none w-full"
                    style={{ color: "#ffffff" }}
                  />
                </div>
              </div>
            </div>

            {loadingTrains && <Loading message={`Fetching ${selectedType} fleet...`} />}

            {!loadingTrains && trains.length > 0 && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredTrains.slice(0, limit).map((tr, idx) => (
                    <motion.div
                      key={`${tr.train_number}-${idx}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(idx * 0.01, 0.2) }}
                      className="p-4 rounded-2xl border border-slate-800 bg-[#0b101b]/95 hover:border-slate-700 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/35 text-indigo-300">
                            #{tr.train_number}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">
                            {tr.train_category}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-white mt-2 line-clamp-1">
                          {tr.train_name}
                        </h3>
                        <p className="font-mono text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                          <span className="text-emerald-300">{tr.source_station_code}</span>
                          <FaArrowRight className="w-2.5 h-2.5 text-slate-600" />
                          <span className="text-sky-300">{tr.destination_station_code}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 pt-2.5 border-t border-slate-800/70">
                        <Link
                          to={`/live?train=${tr.train_number}`}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300"
                        >
                          <FaTrain className="w-2.5 h-2.5" /> Live
                        </Link>
                        <Link
                          to={`/schedule?train=${tr.train_number}`}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-orange-500/10 border border-orange-500/25 text-orange-300"
                        >
                          <FaCalendarAlt className="w-2.5 h-2.5" /> Schedule
                        </Link>
                        <Link
                          to={`/coaches?train=${tr.train_number}`}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-300"
                        >
                          <FaCouch className="w-2.5 h-2.5" /> Coaches
                        </Link>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {filteredTrains.length > limit && (
                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => setLimit((prev) => prev + 50)}
                      className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm font-semibold text-white cursor-pointer"
                    >
                      Load 50 More ({filteredTrains.length - limit} remaining)
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
