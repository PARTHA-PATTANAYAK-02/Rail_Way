import { useState, useEffect, useCallback, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaBroadcastTower,
  FaSearch,
  FaTrain,
  FaSync,
  FaClock,
  FaCalendarAlt,
  FaArrowRight,
} from "react-icons/fa";
import {
  cachedGet,
  CACHE_TTL,
  getStationsLookup,
  parseApiError,
  formatTime12,
  withLang,
} from "../utils/api.js";
import { useLanguage } from "../context/LanguageContext.jsx";
import AppHeader from "../components/AppHeader.jsx";
import Footer from "../components/Footer.jsx";
import Loading from "../components/Loading.jsx";
import ErrorDisplay from "../components/ErrorDisplay.jsx";
import StationSearchInput from "../components/StationSearchInput.jsx";
import WeatherWidget from "../components/WeatherWidget.jsx";
import FavoriteButton from "../components/FavoriteButton.jsx";

const QUICK_STATIONS = [
  { code: "HWH", label: "Howrah Jn" },
  { code: "SDAH", label: "Sealdah" },
  { code: "NDLS", label: "New Delhi" },
  { code: "MMCT", label: "Mumbai Central" },
  { code: "MAS", label: "Chennai Central" },
  { code: "SBC", label: "KSR Bengaluru" },
];

const ALL_DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export default function StationBoard() {
  const { lang } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCode = (searchParams.get("code") || "").toUpperCase();

  const [stationsList, setStationsList] = useState([]);
  const [loadingStations, setLoadingStations] = useState(true);
  const [stationCode, setStationCode] = useState(initialCode || "HWH");
  const [stationDisplay, setStationDisplay] = useState(
    initialCode || "Howrah Jn (HWH)"
  );

  const [tab, setTab] = useState("live"); // "live" | "timetable"
  const [liveData, setLiveData] = useState(null);
  const [timetableData, setTimetableData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [filterQuery, setFilterQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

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

  const fetchBoard = useCallback(
    async (codeOverride, tabOverride = tab) => {
      const code = (codeOverride || stationCode).trim().toUpperCase();
      if (!code) {
        setError("Please select a valid station.");
        return;
      }

      setLoading(true);
      setError("");

      try {
        if (tabOverride === "live") {
          const res = await cachedGet(
            withLang(`/stations/${encodeURIComponent(code)}/live`, lang),
            { ttlMs: CACHE_TTL.LIVE_SHORT }
          );
          setLiveData(res.data?.data || null);
        } else {
          const res = await cachedGet(
            withLang(`/stations/${encodeURIComponent(code)}/trains`, lang),
            { ttlMs: CACHE_TTL.STATIC }
          );
          setTimetableData(res.data?.data || null);
        }
        setSearchParams({ code }, { replace: true });
      } catch (err) {
        setError(parseApiError(err, "Unable to load station data.").message);
      } finally {
        setLoading(false);
      }
    },
    [stationCode, tab, lang, setSearchParams]
  );

  // Auto-load on mount & whenever language changes after initial load
  useEffect(() => {
    const t = setTimeout(() => fetchBoard(stationCode, tab), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const handleTabSwitch = (nextTab) => {
    setTab(nextTab);
    setFilterQuery("");
    setStatusFilter("all");
    if (
      (nextTab === "live" && liveData?.station?.code !== stationCode) ||
      (nextTab === "timetable" && timetableData?.station?.code !== stationCode)
    ) {
      fetchBoard(stationCode, nextTab);
    }
  };

  const liveTrains = useMemo(() => {
    const list = liveData?.trains || [];
    const q = filterQuery.toLowerCase().trim();
    return list.filter((item) => {
      if (statusFilter !== "all" && item.live?.type !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.train?.name?.toLowerCase().includes(q) ||
        item.train?.number?.includes(q) ||
        item.train?.type?.toLowerCase().includes(q)
      );
    });
  }, [liveData, filterQuery, statusFilter]);

  const timetableTrains = useMemo(() => {
    const list = timetableData?.trains || [];
    const q = filterQuery.toLowerCase().trim();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.train?.name?.toLowerCase().includes(q) ||
        item.train?.number?.includes(q) ||
        item.train?.source?.name?.toLowerCase().includes(q) ||
        item.train?.destination?.name?.toLowerCase().includes(q)
    );
  }, [timetableData, filterQuery]);

  const activeStation =
    tab === "live" ? liveData?.station : timetableData?.station;

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 flex flex-col">
      <div className="fixed inset-0 z-0 pointer-events-none rail-grid-bg opacity-70" />
      <AppHeader />

      <main className="relative z-10 flex-1 max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full">
        {/* Title */}
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/25 text-cyan-400 text-[10px] font-mono font-bold uppercase tracking-wider mb-2">
            <FaBroadcastTower className="w-2.5 h-2.5" />
            Live LED Display &amp; Timetable
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Station Board
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Real-time arrivals, departures, platform numbers &amp; full timetable for any Indian Railways station.
          </p>
        </div>

        {/* Search Deck */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchBoard(stationCode, tab);
          }}
          className="mb-6 p-4 rounded-2xl bg-[#0d1320]/95 border border-slate-700/80 shadow-xl space-y-3"
        >
          <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
            <div className="flex-1">
              <StationSearchInput
                stations={stationsList}
                loading={loadingStations}
                label="Station"
                code={stationCode}
                displayValue={stationDisplay}
                accent="cyan"
                placeholder="Search station name or code (e.g. HWH, NDLS)..."
                onSelectStation={(code, label) => {
                  setStationCode(code);
                  setStationDisplay(label);
                }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="sm:self-end h-[54px] px-7 rounded-2xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <FaSearch className="w-3.5 h-3.5" />
              <span>Load Board</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mr-1">
              Major hubs:
            </span>
            {QUICK_STATIONS.map((s) => (
              <button
                key={s.code}
                type="button"
                onClick={() => {
                  setStationCode(s.code);
                  setStationDisplay(`${s.label} (${s.code})`);
                  fetchBoard(s.code, tab);
                }}
                className={`font-mono text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                  stationCode === s.code
                    ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-300"
                    : "bg-slate-950 hover:bg-slate-800 border-slate-800 text-slate-300"
                }`}
              >
                {s.code}
              </button>
            ))}
          </div>
        </form>

        {/* Station Header + Tabs */}
        {activeStation && (
          <div className="mb-5 rounded-2xl border border-slate-800/90 bg-[#0b101b]/95 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                  {activeStation.name}
                </h2>
                <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-cyan-500/12 border border-cyan-500/30 text-cyan-300">
                  {activeStation.code}
                </span>
                {activeStation.city && (
                  <span className="text-xs text-slate-400">
                    {activeStation.city}
                  </span>
                )}
              </div>
              <p className="text-xs font-mono text-slate-400 mt-1">
                {tab === "live" && liveData?.window
                  ? `Live window: ${liveData.window.from} – ${liveData.window.to} • ${liveData.count ?? liveTrains.length} trains`
                  : `${timetableData?.count ?? timetableTrains.length} scheduled trains`}
              </p>
              {activeStation.lat != null && activeStation.lng != null && (
                <div className="mt-2.5">
                  <WeatherWidget
                    stationLabel={activeStation.name}
                    lat={activeStation.lat}
                    lng={activeStation.lng}
                    compact
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800">
                <button
                  type="button"
                  onClick={() => handleTabSwitch("live")}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    tab === "live"
                      ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                      : "text-slate-400 hover:text-white border border-transparent"
                  }`}
                >
                  <FaBroadcastTower className="w-3 h-3" />
                  <span>Live Board</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleTabSwitch("timetable")}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    tab === "timetable"
                      ? "bg-orange-500/20 text-orange-300 border border-orange-500/30"
                      : "text-slate-400 hover:text-white border border-transparent"
                  }`}
                >
                  <FaCalendarAlt className="w-3 h-3" />
                  <span>Full Timetable</span>
                </button>
              </div>

              <FavoriteButton
                type="station"
                code={activeStation?.code || stationCode}
                name={activeStation?.name || stationCode}
              />

              <button
                type="button"
                onClick={() => fetchBoard(stationCode, tab)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                <FaSync className={`w-3 h-3 ${loading ? "animate-spin text-cyan-400" : ""}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>
        )}

        {/* Filter Bar */}
        {!loading && !error && (liveData || timetableData) && (
          <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex items-center bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 sm:w-80">
              <FaSearch className="w-3 h-3 text-slate-500 mr-2 shrink-0" />
              <input
                type="text"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder="Filter by train name, number or type..."
                className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none w-full"
              />
            </div>

            {tab === "live" && (
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: "all", label: "All" },
                  { id: "at-station", label: "At Station" },
                  { id: "upcoming", label: "Upcoming" },
                  { id: "departed", label: "Departed" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                      statusFilter === f.id
                        ? "bg-slate-800 text-white border-slate-600"
                        : "bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {loading && <Loading message="Loading station display board..." />}

        {error && !loading && (
          <ErrorDisplay
            title="Station Board Error"
            message={error}
            onRetry={() => fetchBoard(stationCode, tab)}
          />
        )}

        {/* LED-Style Live Board Table */}
        <AnimatePresence mode="wait">
          {!loading && !error && tab === "live" && liveData && (
            <motion.div
              key="live-board"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-2xl border border-slate-800 bg-[#05080f] overflow-hidden shadow-2xl"
            >
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-950 border-b border-slate-800 text-[10px] font-mono uppercase tracking-wider text-amber-400/90">
                      <th className="py-3 px-4">Train</th>
                      <th className="py-3 px-4">Route</th>
                      <th className="py-3 px-4">Sch / Exp Arr</th>
                      <th className="py-3 px-4">Sch / Exp Dep</th>
                      <th className="py-3 px-4">PF</th>
                      <th className="py-3 px-4">Status / Delay</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 font-mono text-xs">
                    {liveTrains.map((item, idx) => {
                      const tr = item.train || {};
                      const st = item.stop || {};
                      const lv = item.live || {};
                      const delay = lv.delayMinutes ?? 0;
                      const isAtStation = lv.type === "at-station";
                      return (
                        <tr
                          key={`${tr.number}-${idx}`}
                          className={`transition-colors ${
                            isAtStation
                              ? "bg-emerald-500/8 hover:bg-emerald-500/12"
                              : "hover:bg-slate-900/70"
                          }`}
                        >
                          <td className="py-3.5 px-4">
                            <Link
                              to={`/live?train=${tr.number}`}
                              className="group block"
                            >
                              <span className="text-amber-300 font-bold text-sm group-hover:underline">
                                {tr.number}
                              </span>
                              <span className="block font-sans text-xs font-semibold text-white mt-0.5 max-w-[240px] truncate">
                                {tr.name}
                              </span>
                            </Link>
                          </td>
                          <td className="py-3.5 px-4 text-slate-400 whitespace-nowrap">
                            <span>{tr.source}</span>
                            <FaArrowRight className="inline w-2 h-2 mx-1.5 text-slate-600" />
                            <span>{tr.destination}</span>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {st.arrival ? (
                              <div>
                                <span className="text-slate-300">
                                  {formatTime12(st.arrival)}
                                </span>
                                {lv.expectedArrivalTime && (
                                  <span className="block text-[10px] text-cyan-300">
                                    Exp {formatTime12(lv.expectedArrivalTime)}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-600">Starts</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {st.departure ? (
                              <div>
                                <span className="text-emerald-300">
                                  {formatTime12(st.departure)}
                                </span>
                                {lv.expectedDepartureTime && (
                                  <span className="block text-[10px] text-amber-300">
                                    Exp {formatTime12(lv.expectedDepartureTime)}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-600">Ends</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            {st.platform ? (
                              <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-300 font-extrabold">
                                {st.platform}
                              </span>
                            ) : (
                              <span className="text-slate-600">—</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="flex flex-col items-start gap-1">
                              <span
                                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                                  isAtStation
                                    ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                                    : lv.type === "departed"
                                      ? "bg-slate-800 border-slate-700 text-slate-400"
                                      : "bg-sky-500/15 border-sky-500/35 text-sky-300"
                                }`}
                              >
                                {lv.type?.replace("-", " ") || "Scheduled"}
                              </span>
                              {delay > 0 ? (
                                <span className="text-[10px] font-bold text-rose-400">
                                  +{delay}m late
                                </span>
                              ) : delay < 0 ? (
                                <span className="text-[10px] font-bold text-sky-400">
                                  {Math.abs(delay)}m early
                                </span>
                              ) : (
                                <span className="text-[10px] text-emerald-400">
                                  On time
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {liveTrains.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-slate-500 font-sans text-xs">
                          No trains match the current filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {/* Full Timetable View */}
          {!loading && !error && tab === "timetable" && timetableData && (
            <motion.div
              key="full-timetable"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-2xl border border-slate-800 bg-[#0b101b]/95 overflow-hidden shadow-xl"
            >
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-950/80 border-b border-slate-800 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      <th className="py-3 px-4">Train</th>
                      <th className="py-3 px-4">Origin → Dest</th>
                      <th className="py-3 px-4">Arrival</th>
                      <th className="py-3 px-4">Departure</th>
                      <th className="py-3 px-4">Run Days</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 text-xs">
                    {timetableTrains.slice(0, 120).map((item, idx) => {
                      const tr = item.train || {};
                      const st = item.stop || {};
                      const days = new Set(
                        (tr.runDays || []).map((d) => String(d).toLowerCase())
                      );
                      return (
                        <tr
                          key={`${tr.number}-${idx}`}
                          className="hover:bg-slate-800/35 transition-colors"
                        >
                          <td className="py-3 px-4">
                            <span className="font-mono font-bold text-orange-300 mr-2">
                              {tr.number}
                            </span>
                            <span className="font-semibold text-white">
                              {tr.name}
                            </span>
                            {tr.type && (
                              <span className="block text-[10px] text-slate-500 mt-0.5">
                                {tr.type}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                            {tr.source?.code || tr.source} → {tr.destination?.code || tr.destination}
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-200 whitespace-nowrap">
                            {st.arrival ? formatTime12(st.arrival) : <span className="text-slate-600">Starts</span>}
                          </td>
                          <td className="py-3 px-4 font-mono text-emerald-300 whitespace-nowrap">
                            {st.departure ? formatTime12(st.departure) : <span className="text-slate-600">Ends</span>}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex gap-0.5">
                              {ALL_DAYS.map((d) => (
                                <span
                                  key={d}
                                  className={`font-mono text-[9px] font-bold uppercase w-4 h-4 rounded flex items-center justify-center ${
                                    days.has(d)
                                      ? "bg-emerald-500/15 text-emerald-300"
                                      : "bg-slate-900 text-slate-700"
                                  }`}
                                >
                                  {d[0]}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <Link
                              to={`/live?train=${tr.number}`}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-300 font-semibold text-[11px] mr-1"
                            >
                              <FaTrain className="w-2.5 h-2.5" /> Live
                            </Link>
                            <Link
                              to={`/schedule?train=${tr.number}`}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/25 text-orange-300 font-semibold text-[11px]"
                            >
                              <FaClock className="w-2.5 h-2.5" /> Route
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {timetableTrains.length > 120 && (
                <div className="p-3 text-center text-[11px] font-mono text-slate-500 border-t border-slate-800">
                  Showing first 120 of {timetableTrains.length} trains — use search above to narrow down.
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
