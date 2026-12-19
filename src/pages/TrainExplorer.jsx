import { useState, useEffect, useMemo } from "react";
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
import fetchApi, { parseApiError } from "../utils/api.js";
import AppHeader from "../components/AppHeader.jsx";
import Footer from "../components/Footer.jsx";
import Loading from "../components/Loading.jsx";
import ErrorDisplay from "../components/ErrorDisplay.jsx";

export default function TrainExplorer() {
  const [types, setTypes] = useState([]);
  const [loadingTypes, setLoadingTypes] = useState(true);
  const [selectedType, setSelectedType] = useState("");
  const [trains, setTrains] = useState([]);
  const [loadingTrains, setLoadingTrains] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(50);

  useEffect(() => {
    let mounted = true;
    fetchApi
      .get("/lookup/trains/types")
      .then((res) => {
        if (!mounted) return;
        const list = res.data?.data || [];
        setTypes(list);
      })
      .catch((err) => {
        if (mounted) {
          setError(parseApiError(err, "Unable to load train categories.").message);
        }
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
    try {
      const res = await fetchApi.get(
        `/lookup/trains/filter?type=${encodeURIComponent(typeName)}`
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
        </div>

        {loadingTypes && <Loading message="Loading train categories..." />}
        {error && !loadingTypes && !loadingTrains && (
          <ErrorDisplay title="Explorer Error" message={error} showRetry={false} />
        )}

        {/* Categories Grid */}
        {!loadingTypes && types.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 mb-7">
            {types.map((t) => {
              const active = selectedType === t.type;
              return (
                <button
                  key={t.type}
                  type="button"
                  onClick={() => handleSelectType(t.type)}
                  className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    active
                      ? "bg-indigo-500/18 border-indigo-400/70 text-white shadow-lg shadow-indigo-500/10"
                      : "bg-[#0b101b]/95 border-slate-800 hover:border-slate-700 text-slate-200"
                  }`}
                >
                  <span className="text-xs font-bold block truncate" title={t.type}>
                    {t.type}
                  </span>
                  <span
                    className={`font-mono text-lg font-extrabold mt-1 block ${
                      active ? "text-indigo-300" : "text-slate-400"
                    }`}
                  >
                    {Number(t.count || 0).toLocaleString("en-IN")}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Selected Category Trains */}
        {selectedType && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-white">
                  {selectedType}
                </h2>
                <p className="text-xs font-mono text-slate-400">
                  {filteredTrains.length.toLocaleString("en-IN")} trains found
                </p>
              </div>

              <div className="relative flex items-center bg-[#0d1320] border border-slate-700/80 rounded-xl px-3.5 py-2 sm:w-80">
                <FaSearch className="w-3 h-3 text-slate-500 mr-2 shrink-0" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setLimit(50);
                  }}
                  placeholder="Search train or station code..."
                  className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none w-full"
                />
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
