import { useState, useEffect, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaTrain,
  FaSearch,
  FaCouch,
  FaLayerGroup,
  FaArrowRight,
  FaMapMarkerAlt,
  FaCalendarAlt,
  FaRoute,
  FaCamera,
} from "react-icons/fa";
import {
  cachedGet,
  CACHE_TTL,
  extractTrainNumber,
  parseApiError,
} from "../utils/api.js";
import AppHeader from "../components/AppHeader.jsx";
import Loading from "../components/Loading.jsx";
import Footer from "../components/Footer.jsx";
import ErrorDisplay from "../components/ErrorDisplay.jsx";
import TrainPhotoBanner from "../components/TrainPhotoBanner.jsx";
import FavoriteButton from "../components/FavoriteButton.jsx";
import { downloadTrainSnapshot } from "../utils/snapshotCard.js";
import TrainSearchInput from "../components/TrainSearchInput.jsx";
import TrainRakeViewer from "../components/TrainRakeViewer.jsx";
import SearchEmptyState from "../components/SearchEmptyState.jsx";

export default function CoachComposition() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTrain = searchParams.get("train") || "";

  const [trainNumber, setTrainNumber] = useState(initialTrain);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedCoach, setSelectedCoach] = useState(null);

  const fetchCoaches = useCallback(
    async (rawNumber) => {
      const num = extractTrainNumber(rawNumber);
      if (!num) {
        setError("Please select or enter a valid train number.");
        return;
      }

      setLoading(true);
      setError("");
      setData(null);
      setSelectedCoach(null);

      try {
        const response = await cachedGet(
          `/trains/${encodeURIComponent(num)}/coaches`,
          { ttlMs: CACHE_TTL.STATIC }
        );
        const resData = response.data?.data || response.data;
        setData(resData);
        setSearchParams({ train: num }, { replace: true });

        const list = resData?.rake || resData?.coaches || [];
        const defaultPick = list.find((c) => c.hasSeats) || list[0] || null;
        setSelectedCoach(defaultPick);
      } catch (err) {
        const parsed = parseApiError(
          err,
          "Coach composition not found for this train."
        );
        setError(parsed.message);
      } finally {
        setLoading(false);
      }
    },
    [setSearchParams]
  );

  useEffect(() => {
    if (!initialTrain) return;
    const t = setTimeout(() => fetchCoaches(initialTrain), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const coaches = data?.rake || data?.coaches || [];
  const totalBerths = coaches.reduce((sum, c) => sum + (c.totalBerths || 0), 0);
  const passengerCount = coaches.filter((c) => c.hasSeats).length;

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 flex flex-col">
      <div className="fixed inset-0 z-0 pointer-events-none rail-grid-bg opacity-70" />
      <AppHeader />

      <main className="relative z-10 flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-8 w-full">
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-400 text-[10px] font-mono font-bold uppercase tracking-wider mb-2">
            <FaCouch className="w-2.5 h-2.5" />
            Interactive Rake &amp; Blueprints
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Coach Composition
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Visual locomotive &amp; LHB rake layout with interactive cabin-by-cabin berth blueprints.
          </p>
        </div>

        {/* Search */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchCoaches(trainNumber);
          }}
          className="mb-6 p-2 rounded-2xl bg-[#0d1320]/95 border border-slate-700/80 shadow-xl"
        >
          <div className="flex flex-col sm:flex-row items-stretch gap-2">
            <div className="flex-1 bg-slate-950/70 border border-slate-800 rounded-xl px-1 flex items-center">
              <TrainSearchInput
                trainNumber={trainNumber}
                setTrainNumber={setTrainNumber}
                onSelectTrain={(t) => fetchCoaches(t.number)}
                placeholder="Search train by name or number (e.g. 12301, Rajdhani)..."
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-11 px-6 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <FaSearch className="w-3.5 h-3.5" />
              <span>Inspect Rake</span>
            </button>
          </div>
        </form>

        {loading && <Loading message="Loading coach formation & berth blueprints..." />}

        {error && !loading && (
          <ErrorDisplay
            title="Unable to Load Rake"
            message={error}
            onRetry={() => fetchCoaches(trainNumber)}
            variant="warning"
          />
        )}

        {!data && !loading && !error && (
          <SearchEmptyState
            icon={FaCouch}
            title="Inspect interactive coach & berth layouts"
            subtitle="Choose a train below or search above to view the full locomotive/LHB rake and click any coach for cabin-by-cabin blueprints."
            accentClass="from-amber-400 to-orange-500"
            onSelectSuggestion={(item) => {
              setTrainNumber(item.number);
              fetchCoaches(item.number);
            }}
          />
        )}

        <AnimatePresence>
          {data && !loading && !error && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-5"
            >
              {/* Scenic Train-Family Photo Hero Banner + Pin + Share PNG */}
              <TrainPhotoBanner
                trainName={data.trainName || "Express Service"}
                trainNumber={data.trainNumber}
                badge="Coach Layout"
                subtitle={
                  data.sourceStation && data.destinationStation
                    ? `${data.sourceStation.name} (${data.sourceStation.code}) → ${data.destinationStation.name} (${data.destinationStation.code})`
                    : `${data.totalCoaches || coaches.length} coaches in rake`
                }
                actions={
                  <>
                    <FavoriteButton
                      number={data.trainNumber}
                      name={data.trainName || `Train #${data.trainNumber}`}
                      route={
                        data.sourceStation && data.destinationStation
                          ? `${data.sourceStation.code} → ${data.destinationStation.code}`
                          : ""
                      }
                    />
                    <button
                      type="button"
                      onClick={() =>
                        downloadTrainSnapshot({
                          kind: "COACH LAYOUT",
                          trainNumber: data.trainNumber,
                          trainName: data.trainName || `Train #${data.trainNumber}`,
                          route:
                            data.sourceStation && data.destinationStation
                              ? `${data.sourceStation.name} → ${data.destinationStation.name}`
                              : "",
                          accent: "#f59e0b",
                          stats: [
                            {
                              label: "Total Units",
                              value: `${data.totalCoaches || coaches.length}`,
                              color: "#fcd34d",
                            },
                            {
                              label: "Selected Coach",
                              value: selectedCoach?.code || selectedCoach?.position || "—",
                              color: "#38bdf8",
                            },
                            {
                              label: "Seats / Berths",
                              value: selectedCoach?.totalBerths
                                ? `${selectedCoach.totalBerths}`
                                : "Standard",
                              color: "#34d399",
                            },
                          ],
                          highlight: `Rake: ${coaches
                            .slice(0, 12)
                            .map((c) => c.code || c.label || c.position)
                            .filter(Boolean)
                            .join(" • ")}${coaches.length > 12 ? " …" : ""}`,
                        })
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-300/45 text-white rp-keep-white cursor-pointer transition-colors"
                    >
                      <FaCamera className="w-3 h-3 rp-keep-white" />
                      <span className="rp-keep-white">Share PNG</span>
                    </button>
                  </>
                }
              />

              {/* Train Summary Banner */}
              <div className="rounded-2xl border border-slate-800/90 bg-[#0b101b]/95 p-5 sm:p-6 shadow-xl">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
                  <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-amber-500/12 border border-amber-500/30 flex items-center justify-center text-amber-400 text-xl shrink-0">
                      <FaTrain />
                    </div>
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                          {data.trainName || "Express Service"}
                        </h2>
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-amber-500/12 border border-amber-500/30 text-amber-400">
                          #{data.trainNumber}
                        </span>
                      </div>
                      {data.sourceStation && data.destinationStation && (
                        <div className="flex items-center gap-2 text-xs text-slate-400 mt-1 flex-wrap">
                          <span className="font-semibold text-emerald-300">
                            {data.sourceStation.name} ({data.sourceStation.code})
                          </span>
                          <FaArrowRight className="w-2.5 h-2.5 text-slate-600" />
                          <span className="font-semibold text-sky-300">
                            {data.destinationStation.name} ({data.destinationStation.code})
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold px-3 py-1.5 rounded-xl bg-amber-500/12 border border-amber-500/30 text-amber-300">
                      <FaLayerGroup className="w-3 h-3" />
                      {data.totalCoaches || coaches.length} Units
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold px-3 py-1.5 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-emerald-300">
                      {totalBerths.toLocaleString("en-IN")} Berths
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-300">
                      {passengerCount} Passenger Cars
                    </span>
                  </div>
                </div>

                {/* Class Summary Pills + Cross Links */}
                <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {data.summary && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {Object.entries(data.summary).map(([cls, count]) => (
                        <span
                          key={cls}
                          className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300"
                        >
                          <span className="text-amber-400">{cls}</span>: {count}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <Link
                      to={`/platform?train=${data.trainNumber}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 transition-colors"
                    >
                      <FaMapMarkerAlt className="w-3 h-3" /> Platform View
                    </Link>
                    <Link
                      to={`/schedule?train=${data.trainNumber}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/25 text-orange-300 transition-colors"
                    >
                      <FaCalendarAlt className="w-3 h-3" /> Schedule
                    </Link>
                    <Link
                      to={`/route?train=${data.trainNumber}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/25 text-sky-300 transition-colors"
                    >
                      <FaRoute className="w-3 h-3" /> Route
                    </Link>
                  </div>
                </div>
              </div>

              {/* Realistic Train Rake + Interactive Blueprint */}
              <TrainRakeViewer
                coaches={coaches}
                blueprints={data.blueprints}
                selectedCoach={selectedCoach}
                onSelectCoach={setSelectedCoach}
                trainName={data.trainName}
                trainNumber={data.trainNumber}
                accent="amber"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
}
