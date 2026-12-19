import { useState, useEffect, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaChartBar,
  FaSearch,
  FaTrain,
  FaClock,
  FaExclamationTriangle,
  FaCheckCircle,
  FaCalendarAlt,
  FaRoute,
} from "react-icons/fa";
import {
  cachedGet,
  CACHE_TTL,
  extractTrainNumber,
  parseApiError,
  formatTime12,
  withLang,
} from "../utils/api.js";
import { useLanguage } from "../context/LanguageContext.jsx";
import AppHeader from "../components/AppHeader.jsx";
import Footer from "../components/Footer.jsx";
import Loading from "../components/Loading.jsx";
import ErrorDisplay from "../components/ErrorDisplay.jsx";
import TrainSearchInput from "../components/TrainSearchInput.jsx";
import SearchEmptyState from "../components/SearchEmptyState.jsx";

export default function DelayReport() {
  const { lang } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTrain = searchParams.get("train") || "";

  const [trainNumber, setTrainNumber] = useState(initialTrain);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchDelay = useCallback(
    async (rawNumber) => {
      const num = extractTrainNumber(rawNumber);
      if (!num) {
        setError("Please select or enter a valid train number.");
        return;
      }

      setLoading(true);
      setError("");
      setData(null);

      try {
        const res = await cachedGet(
          withLang(`/trains/${encodeURIComponent(num)}/delay`, lang),
          { ttlMs: CACHE_TTL.STATIC }
        );
        setData(res.data?.data || null);
        setSearchParams({ train: num }, { replace: true });
      } catch (err) {
        setError(parseApiError(err, "Unable to fetch delay history.").message);
      } finally {
        setLoading(false);
      }
    },
    [lang, setSearchParams]
  );

  useEffect(() => {
    if (!initialTrain) return;
    const t = setTimeout(() => fetchDelay(initialTrain), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const summary = data?.summary || {};
  const route = data?.route || [];
  const maxBarDelay = Math.max(
    15,
    ...route.map((r) =>
      Math.max(
        r.arrivalDelayMinutes ?? r.delayArrival ?? 0,
        r.departureDelayMinutes ?? r.delayDeparture ?? 0
      )
    )
  );
  const punctuality = Number(summary.punctualityPercentage ?? 0);

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 flex flex-col">
      <div className="fixed inset-0 z-0 pointer-events-none rail-grid-bg opacity-70" />
      <AppHeader />

      <main className="relative z-10 flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-8 w-full">
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-400 text-[10px] font-mono font-bold uppercase tracking-wider mb-2">
            <FaChartBar className="w-2.5 h-2.5" />
            Historical Punctuality Analytics
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Delay &amp; Punctuality Report
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Inspect historical average delays at every station along a train&apos;s route before you book.
          </p>
        </div>

        {/* Search */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchDelay(trainNumber);
          }}
          className="mb-6 p-2 rounded-2xl bg-[#0d1320]/95 border border-slate-700/80 shadow-xl"
        >
          <div className="flex flex-col sm:flex-row items-stretch gap-2">
            <div className="flex-1 bg-slate-950/70 border border-slate-800 rounded-xl px-1 flex items-center">
              <TrainSearchInput
                trainNumber={trainNumber}
                setTrainNumber={setTrainNumber}
                onSelectTrain={(t) => fetchDelay(t.number)}
                placeholder="Search train by name or number (e.g. 12301)..."
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-11 px-6 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <FaSearch className="w-3.5 h-3.5" />
              <span>Analyze Delay</span>
            </button>
          </div>
        </form>

        {loading && <Loading message="Calculating historical delay patterns..." />}
        {error && !loading && (
          <ErrorDisplay
            title="Delay Report Unavailable"
            message={error}
            onRetry={() => fetchDelay(trainNumber)}
          />
        )}

        {!data && !loading && !error && (
          <SearchEmptyState
            icon={FaChartBar}
            title="Check historical delays before you book"
            subtitle="Select a train below or search above to analyze station-by-station average delays and punctuality percentage."
            accentClass="from-amber-400 to-yellow-500"
            onSelectSuggestion={(item) => {
              setTrainNumber(item.number);
              fetchDelay(item.number);
            }}
          />
        )}

        <AnimatePresence>
          {data && !loading && !error && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
            >
              {/* Train Header */}
              <div className="rounded-2xl border border-slate-800/90 bg-[#0b101b]/95 p-5 sm:p-6 shadow-xl">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
                  <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-amber-500/12 border border-amber-500/30 flex items-center justify-center text-amber-400 text-xl shrink-0">
                      <FaTrain />
                    </div>
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                          {data.trainName}
                        </h2>
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-amber-500/12 border border-amber-500/30 text-amber-300">
                          #{data.trainNumber}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        {data.sourceStation?.name || data.source} →{" "}
                        {data.destinationStation?.name || data.destination}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={`/live?train=${data.trainNumber}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300"
                    >
                      <FaTrain className="w-3 h-3" /> Live
                    </Link>
                    <Link
                      to={`/schedule?train=${data.trainNumber}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-orange-500/10 border border-orange-500/25 text-orange-300"
                    >
                      <FaCalendarAlt className="w-3 h-3" /> Schedule
                    </Link>
                    <Link
                      to={`/route?train=${data.trainNumber}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-sky-500/10 border border-sky-500/25 text-sky-300"
                    >
                      <FaRoute className="w-3 h-3" /> Map
                    </Link>
                  </div>
                </div>

                {/* KPI Row */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
                  <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800">
                    <span className="text-[10px] font-mono uppercase text-slate-500 flex items-center gap-1.5">
                      <FaCheckCircle className="text-emerald-400" /> Punctuality
                    </span>
                    <p
                      className={`font-mono text-2xl font-extrabold mt-1 ${
                        punctuality >= 75
                          ? "text-emerald-400"
                          : punctuality >= 45
                            ? "text-amber-400"
                            : "text-rose-400"
                      }`}
                    >
                      {punctuality.toFixed(1)}%
                    </p>
                    <div className="w-full h-1.5 bg-slate-800 rounded-full mt-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          punctuality >= 75
                            ? "bg-emerald-400"
                            : punctuality >= 45
                              ? "bg-amber-400"
                              : "bg-rose-400"
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, punctuality))}%` }}
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800">
                    <span className="text-[10px] font-mono uppercase text-slate-500 flex items-center gap-1.5">
                      <FaClock className="text-sky-400" /> Avg Arrival Delay
                    </span>
                    <p className="font-mono text-2xl font-extrabold text-white mt-1">
                      {summary.averageArrivalDelayMinutes ?? 0}m
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800">
                    <span className="text-[10px] font-mono uppercase text-slate-500 flex items-center gap-1.5">
                      <FaClock className="text-amber-400" /> Avg Dep Delay
                    </span>
                    <p className="font-mono text-2xl font-extrabold text-white mt-1">
                      {summary.averageDepartureDelayMinutes ?? 0}m
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-950/80 border border-rose-500/25">
                    <span className="text-[10px] font-mono uppercase text-rose-400 flex items-center gap-1.5">
                      <FaExclamationTriangle /> Worst Delay Stop
                    </span>
                    <p className="text-sm font-bold text-white mt-1 truncate">
                      {summary.maxDelayStation?.stationName || "—"}
                    </p>
                    <p className="font-mono text-xs text-rose-300 font-bold">
                      +{summary.maxDelayStation?.delayMinutes ?? 0} min avg
                    </p>
                  </div>
                </div>
              </div>

              {/* Station-by-Station Delay Bar Chart */}
              <div className="rounded-2xl border border-slate-800/90 bg-[#0b101b]/95 p-5 sm:p-6 shadow-xl">
                <h3 className="text-base font-extrabold text-white mb-4 flex items-center gap-2">
                  <FaChartBar className="text-amber-400" />
                  Station-wise Average Delay
                </h3>

                <div className="space-y-3">
                  {route.map((stop) => {
                    const arrDelay = Math.max(
                      0,
                      stop.arrivalDelayMinutes ?? stop.delayArrival ?? 0
                    );
                    const depDelay = Math.max(
                      0,
                      stop.departureDelayMinutes ?? stop.delayDeparture ?? 0
                    );
                    const peak = Math.max(arrDelay, depDelay);
                    const barPct = Math.round((peak / maxBarDelay) * 100);
                    const barColor =
                      peak <= 10
                        ? "bg-emerald-400"
                        : peak <= 30
                          ? "bg-amber-400"
                          : "bg-rose-500";

                    return (
                      <div
                        key={`${stop.stationCode}-${stop.sequence}`}
                        className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-2"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-white">
                              {stop.stationName}
                            </span>
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-300">
                              {stop.stationCode}
                            </span>
                            {stop.scheduledArrival && (
                              <span className="font-mono text-[10px] text-slate-500">
                                Sch Arr {formatTime12(stop.scheduledArrival)}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-3 font-mono text-xs shrink-0">
                            <span className="text-slate-400">
                              Arr: <strong className="text-white">+{arrDelay}m</strong>
                            </span>
                            <span className="text-slate-400">
                              Dep: <strong className="text-white">+{depDelay}m</strong>
                            </span>
                          </div>
                        </div>

                        <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${barPct}%` }}
                            transition={{ duration: 0.5 }}
                            className={`h-full rounded-full ${barColor}`}
                          />
                        </div>
                      </div>
                    );
                  })}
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
