import { useState, useEffect, useCallback, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaTrain,
  FaSearch,
  FaClock,
  FaTachometerAlt,
  FaMapMarkerAlt,
  FaRoute,
  FaBolt,
  FaCalendarAlt,
  FaCouch,
  FaExchangeAlt,
  FaChartBar,
  FaCamera,
} from "react-icons/fa";
import {
  cachedGet,
  CACHE_TTL,
  extractTrainNumber,
  parseApiError,
  formatDuration,
  formatTime12,
  withLang,
} from "../utils/api.js";
import { useLanguage } from "../context/LanguageContext.jsx";
import { getCoachCodeStyle } from "../utils/coachUtils.js";
import AppHeader from "../components/AppHeader.jsx";
import Loading from "../components/Loading.jsx";
import Footer from "../components/Footer.jsx";
import ErrorDisplay from "../components/ErrorDisplay.jsx";
import TrainPhotoBanner from "../components/TrainPhotoBanner.jsx";
import FavoriteButton from "../components/FavoriteButton.jsx";
import { downloadTrainSnapshot } from "../utils/snapshotCard.js";
import TrainSearchInput from "../components/TrainSearchInput.jsx";
import SearchEmptyState from "../components/SearchEmptyState.jsx";

const ALL_DAYS = [
  { key: "mon", label: "M" },
  { key: "tue", label: "T" },
  { key: "wed", label: "W" },
  { key: "thu", label: "T" },
  { key: "fri", label: "F" },
  { key: "sat", label: "S" },
  { key: "sun", label: "S" },
];

export default function TrainSchedule() {
  const { lang } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTrain = searchParams.get("train") || "";

  const [trainNumber, setTrainNumber] = useState(initialTrain);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [stationFilter, setStationFilter] = useState("");

  const fetchSchedule = useCallback(
    async (rawNumber) => {
      const num = extractTrainNumber(rawNumber);
      if (!num) {
        setError("Please select or enter a valid train number.");
        return;
      }

      setLoading(true);
      setError("");
      setData(null);
      setStationFilter("");

      try {
        const response = await cachedGet(
          withLang(`/trains/${encodeURIComponent(num)}?haltsOnly=true`, lang),
          { ttlMs: CACHE_TTL.STATIC }
        );
        setData(response.data?.data || null);
        setSearchParams({ train: num }, { replace: true });
      } catch (err) {
        const parsed = parseApiError(err, "Unable to fetch train schedule.");
        setError(parsed.message);
      } finally {
        setLoading(false);
      }
    },
    [lang, setSearchParams]
  );

  useEffect(() => {
    const activeNum = data?.train?.number || initialTrain;
    if (!activeNum) return;
    const t = setTimeout(() => fetchSchedule(activeNum), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const train = data?.train;
  const route = useMemo(() => data?.route || [], [data]);
  const runDaysSet = useMemo(
    () => new Set((train?.runDays || []).map((d) => String(d).toLowerCase())),
    [train]
  );

  const filteredRoute = useMemo(() => {
    const q = stationFilter.toLowerCase().trim();
    if (!q) return route;
    return route.filter(
      (r) =>
        r.station?.name?.toLowerCase().includes(q) ||
        r.station?.code?.toLowerCase().includes(q)
    );
  }, [route, stationFilter]);

  const coachCodes = train?.coachPosition
    ? String(train.coachPosition).split("-").filter(Boolean)
    : [];

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 flex flex-col">
      <div className="fixed inset-0 z-0 pointer-events-none rail-grid-bg opacity-70" />
      <AppHeader />

      <main className="relative z-10 flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-8 w-full">
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-orange-500/10 border border-orange-500/25 text-orange-400 text-[10px] font-mono font-bold uppercase tracking-wider mb-2">
            <FaClock className="w-2.5 h-2.5" />
            Complete Timetable
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Train Schedule
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Station-wise arrival, departure, halt durations, operating days &amp; coach order.
          </p>
        </div>

        {/* Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchSchedule(trainNumber);
          }}
          className="mb-6 p-2 rounded-2xl bg-[#0d1320]/95 border border-slate-700/80 shadow-xl"
        >
          <div className="flex flex-col sm:flex-row items-stretch gap-2">
            <div className="flex-1 bg-slate-950/70 border border-slate-800 rounded-xl px-1 flex items-center">
              <TrainSearchInput
                trainNumber={trainNumber}
                setTrainNumber={setTrainNumber}
                onSelectTrain={(t) => fetchSchedule(t.number)}
                placeholder="Search train by name or number (e.g. 12301, Rajdhani)..."
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-11 px-6 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:opacity-50 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <FaSearch className="w-3.5 h-3.5" />
              <span>Find Schedule</span>
            </button>
          </div>
        </form>

        {loading && <Loading message="Fetching complete timetable..." />}

        {error && !loading && (
          <ErrorDisplay
            title="Unable to Load Schedule"
            message={error}
            onRetry={() => fetchSchedule(trainNumber)}
          />
        )}

        {!train && !loading && !error && (
          <SearchEmptyState
            icon={FaClock}
            title="Explore a complete train timetable"
            subtitle="Pick a popular express below or search above to see every halt, arrival/departure time, running days & coach order."
            accentClass="from-orange-400 to-amber-500"
            onSelectSuggestion={(item) => {
              setTrainNumber(item.number);
              fetchSchedule(item.number);
            }}
          />
        )}

        <AnimatePresence>
          {train && !loading && !error && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-5"
            >
              {/* Scenic Train-Family Photo Hero Banner + Pin + Share PNG */}
              <TrainPhotoBanner
                trainName={train.name}
                trainNumber={train.number}
                badge={train.category || train.type || "Timetable"}
                subtitle={`${train.source?.name || train.source?.code || ""} → ${
                  train.destination?.name || train.destination?.code || ""
                } • ${train.totalHalts || route.length} halts`}
                actions={
                  <>
                    <FavoriteButton
                      number={train.number}
                      name={train.name}
                      route={`${train.source?.code || ""} → ${train.destination?.code || ""}`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        downloadTrainSnapshot({
                          kind: "TIMETABLE",
                          trainNumber: train.number,
                          trainName: train.name,
                          route: `${train.source?.name || train.source?.code || ""} → ${
                            train.destination?.name || train.destination?.code || ""
                          }`,
                          accent: "#f97316",
                          stats: [
                            {
                              label: "Total Halts",
                              value: `${train.totalHalts || route.length}`,
                              color: "#fb923c",
                            },
                            {
                              label: "Distance",
                              value: train.distanceKm ? `${train.distanceKm} km` : "—",
                              color: "#38bdf8",
                            },
                            {
                              label: "Category",
                              value: train.category || train.type || "Express",
                              color: "#fcd34d",
                            },
                          ],
                          highlight: `First Departure: ${route[0]?.station?.code || train.source?.code || ""} • Terminus: ${route[route.length - 1]?.station?.code || train.destination?.code || ""}`,
                        })
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-orange-500/20 hover:bg-orange-500/35 border border-orange-300/45 text-white rp-keep-white cursor-pointer transition-colors"
                    >
                      <FaCamera className="w-3 h-3 rp-keep-white" />
                      <span className="rp-keep-white">Share PNG</span>
                    </button>
                  </>
                }
              />

              {/* Train Hero */}
              <div className="rounded-2xl border border-slate-800/90 bg-[#0b101b]/95 p-5 sm:p-6 shadow-2xl">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
                  <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-orange-500/12 border border-orange-500/30 flex items-center justify-center text-orange-400 text-xl shrink-0">
                      <FaTrain />
                    </div>
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                          {train.name}
                        </h2>
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-orange-500/12 border border-orange-500/30 text-orange-400">
                          #{train.number}
                        </span>
                        {train.hasReversal && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-rose-500/15 border border-rose-500/30 text-rose-300">
                            <FaExchangeAlt className="w-2.5 h-2.5" /> Reversal
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        {train.category || train.type || "Express"} •{" "}
                        <span className="text-amber-300 font-semibold">
                          {train.totalHalts || route.length} halts
                        </span>
                        {train.returnTrain && (
                          <>
                            {" "}• Return:{" "}
                            <button
                              type="button"
                              onClick={() => {
                                setTrainNumber(train.returnTrain);
                                fetchSchedule(train.returnTrain);
                              }}
                              className="font-mono text-sky-400 hover:underline cursor-pointer"
                            >
                              #{train.returnTrain}
                            </button>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Run days 7-pill bar */}
                  <div className="flex flex-col sm:items-end gap-1.5">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                      Running Days
                    </span>
                    <div className="flex items-center gap-1">
                      {ALL_DAYS.map((d) => {
                        const active = runDaysSet.has(d.key);
                        return (
                          <span
                            key={d.key}
                            title={d.key.toUpperCase()}
                            className={`w-7 h-7 rounded-lg font-mono text-[11px] font-bold flex items-center justify-center border ${
                              active
                                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                                : "bg-slate-950 border-slate-800/80 text-slate-600"
                            }`}
                          >
                            {d.label}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Origin → Destination Strip */}
                <div className="mt-5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <span className="text-[10px] font-mono uppercase text-slate-500">
                      Origin
                    </span>
                    <p className="text-base sm:text-xl font-extrabold text-white truncate">
                      {train.source?.name}
                    </p>
                    <span className="font-mono text-xs font-bold text-emerald-400">
                      {train.source?.code}
                    </span>
                  </div>

                  <div className="flex-1 hidden sm:flex flex-col items-center max-w-xs">
                    <div className="font-mono text-[11px] text-amber-300 font-bold mb-1">
                      {formatDuration(train.duration)}
                    </div>
                    <div className="w-full h-0.5 bg-gradient-to-r from-emerald-500/60 via-orange-400/60 to-sky-500/60 relative">
                      <span className="absolute -left-1 -top-1 w-2.5 h-2.5 rounded-full bg-emerald-400" />
                      <span className="absolute -right-1 -top-1 w-2.5 h-2.5 rounded-full bg-sky-400" />
                    </div>
                    <div className="font-mono text-[11px] text-slate-400 mt-1">
                      {train.distance} km
                    </div>
                  </div>

                  <div className="text-right min-w-0">
                    <span className="text-[10px] font-mono uppercase text-slate-500">
                      Destination
                    </span>
                    <p className="text-base sm:text-xl font-extrabold text-white truncate">
                      {train.destination?.name}
                    </p>
                    <span className="font-mono text-xs font-bold text-sky-400">
                      {train.destination?.code}
                    </span>
                  </div>
                </div>

                {/* Stats + Classes */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5">
                  {[
                    { icon: FaRoute, label: "Distance", val: `${train.distance} km` },
                    { icon: FaClock, label: "Duration", val: formatDuration(train.duration) },
                    { icon: FaTachometerAlt, label: "Avg Speed", val: `${train.avgSpeed} km/h` },
                    { icon: FaBolt, label: "Max Speed", val: `${train.maxSpeed} km/h` },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80"
                    >
                      <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-1">
                        <item.icon className="w-2.5 h-2.5 text-orange-400" />
                        {item.label}
                      </span>
                      <p className="font-mono font-bold text-sm text-white">{item.val}</p>
                    </div>
                  ))}
                </div>

                {/* Available Classes */}
                {(train.availableClasses?.length > 0 || train.classes?.length > 0) && (
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mr-1">
                      Classes:
                    </span>
                    {(train.availableClasses || train.classes).map((cls) => (
                      <span
                        key={cls}
                        className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-sky-500/10 border border-sky-500/30 text-sky-300"
                      >
                        {cls}
                      </span>
                    ))}
                  </div>
                )}

                {/* Visual Coach Order Strip */}
                {coachCodes.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-slate-800/80">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <FaCouch className="text-amber-400" /> Coach Formation
                      </span>
                      <Link
                        to={`/coaches?train=${train.number}`}
                        className="text-[11px] font-semibold text-amber-400 hover:underline"
                      >
                        Open interactive rake →
                      </Link>
                    </div>
                    <div className="flex items-center gap-1 overflow-x-auto custom-scrollbar pb-1">
                      {coachCodes.map((code, i) => {
                        const st = getCoachCodeStyle(code);
                        return (
                          <span
                            key={`${code}-${i}`}
                            className={`shrink-0 font-mono text-[10px] font-bold px-2 py-1 rounded-md border ${st.badge}`}
                          >
                            {code}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Cross links */}
                <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-slate-800/80">
                  <Link
                    to={`/live?train=${train.number}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-300 transition-colors"
                  >
                    <FaTrain className="w-3 h-3" /> Track Live
                  </Link>
                  <Link
                    to={`/route?train=${train.number}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/25 text-sky-300 transition-colors"
                  >
                    <FaRoute className="w-3 h-3" /> Route Map
                  </Link>
                  <Link
                    to={`/platform?train=${train.number}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 transition-colors"
                  >
                    <FaMapMarkerAlt className="w-3 h-3" /> Platform
                  </Link>
                  <Link
                    to={`/fare?train=${train.number}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-amber-300 transition-colors"
                  >
                    <FaCalendarAlt className="w-3 h-3" /> Fare Estimate
                  </Link>
                  <Link
                    to={`/delay?train=${train.number}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/25 text-indigo-300 transition-colors"
                  >
                    <FaChartBar className="w-3 h-3" /> Delay Stats
                  </Link>
                </div>
              </div>

              {/* Clean Timetable */}
              <div className="rounded-2xl border border-slate-800/90 bg-[#0b101b]/95 overflow-hidden shadow-xl">
                <div className="p-4 sm:p-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                    <FaRoute className="text-orange-400 w-4 h-4" />
                    Station Timetable
                    <span className="font-mono text-xs font-normal text-slate-500">
                      ({filteredRoute.length} of {route.length})
                    </span>
                  </h3>

                  <div className="relative flex items-center bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-1.5 sm:w-64">
                    <FaSearch className="w-3 h-3 text-slate-500 mr-2 shrink-0" />
                    <input
                      type="text"
                      value={stationFilter}
                      onChange={(e) => setStationFilter(e.target.value)}
                      placeholder="Filter station or code..."
                      className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none w-full"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto custom-scrollbar">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-950/70 text-[10px] font-mono uppercase tracking-wider text-slate-500 border-b border-slate-800">
                        <th className="py-3 px-4">#</th>
                        <th className="py-3 px-4">Station</th>
                        <th className="py-3 px-4">Arrival</th>
                        <th className="py-3 px-4">Departure</th>
                        <th className="py-3 px-4">Halt</th>
                        <th className="py-3 px-4">PF</th>
                        <th className="py-3 px-4 text-right">Distance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 text-sm">
                      {filteredRoute.map((stop, idx) => {
                        const isFirst = stop.sequence === route[0]?.sequence;
                        const isLast =
                          stop.sequence === route[route.length - 1]?.sequence;
                        return (
                          <tr
                            key={`${stop.station?.code}-${stop.sequence}`}
                            className="hover:bg-slate-800/35 transition-colors"
                          >
                            <td className="py-3.5 px-4 font-mono text-xs text-slate-500">
                              {idx + 1}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-white">
                                  {stop.station?.name}
                                </span>
                                <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-orange-300">
                                  {stop.station?.code}
                                </span>
                                {isFirst && (
                                  <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 uppercase">
                                    Start
                                  </span>
                                )}
                                {isLast && (
                                  <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 uppercase">
                                    End
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 font-mono text-xs">
                              {stop.arrival ? (
                                <span className="text-slate-100 font-semibold">
                                  {formatTime12(stop.arrival)}
                                  {stop.arrivalDay > 1 && (
                                    <span className="ml-1 text-[10px] text-orange-400">
                                      D{stop.arrivalDay}
                                    </span>
                                  )}
                                </span>
                              ) : (
                                <span className="text-slate-600">Source</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 font-mono text-xs">
                              {stop.departure ? (
                                <span className="text-emerald-300 font-semibold">
                                  {formatTime12(stop.departure)}
                                  {stop.departureDay > 1 && (
                                    <span className="ml-1 text-[10px] text-orange-400">
                                      D{stop.departureDay}
                                    </span>
                                  )}
                                </span>
                              ) : (
                                <span className="text-slate-600">Dest</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 font-mono text-xs text-slate-300">
                              {stop.haltMinutes ? `${stop.haltMinutes}m` : "—"}
                            </td>
                            <td className="py-3.5 px-4 font-mono text-xs">
                              {stop.platform ? (
                                <span className="px-2 py-0.5 rounded bg-amber-500/12 border border-amber-500/30 text-amber-300 font-bold">
                                  {stop.platform}
                                </span>
                              ) : (
                                <span className="text-slate-600">—</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 font-mono text-xs text-right text-slate-300">
                              {stop.distance ?? 0} km
                            </td>
                          </tr>
                        );
                      })}
                      {filteredRoute.length === 0 && (
                        <tr>
                          <td
                            colSpan={7}
                            className="py-8 text-center text-xs text-slate-500"
                          >
                            No stations matching &ldquo;{stationFilter}&rdquo;
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
}
