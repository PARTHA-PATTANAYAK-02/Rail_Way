import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaSearch,
  FaMapMarkerAlt,
  FaTrain,
  FaExchangeAlt,
  FaLayerGroup,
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
import TrainSearchInput from "../components/TrainSearchInput.jsx";
import TrainRakeViewer from "../components/TrainRakeViewer.jsx";
import SearchEmptyState from "../components/SearchEmptyState.jsx";

export default function PlatformPosition() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTrain = searchParams.get("train") || "";
  const initialStation = searchParams.get("station") || "";

  const [trainNumber, setTrainNumber] = useState(initialTrain);
  const [activeTrainNum, setActiveTrainNum] = useState("");
  const [stationsList, setStationsList] = useState([]);
  const [trainMeta, setTrainMeta] = useState(null);
  const [selectedStation, setSelectedStation] = useState("");

  const [platformData, setPlatformData] = useState(null);
  const [selectedCoach, setSelectedCoach] = useState(null);
  const [error, setError] = useState("");
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [loadingPlatform, setLoadingPlatform] = useState(false);

  const fetchPlatform = useCallback(async (num, stationCode) => {
    if (!num || !stationCode) return;
    setSelectedStation(stationCode);
    setLoadingPlatform(true);
    setError("");
    setPlatformData(null);
    setSelectedCoach(null);

    try {
      const response = await cachedGet(
        `/trains/${encodeURIComponent(num)}/coaches/${encodeURIComponent(stationCode)}`,
        { ttlMs: CACHE_TTL.STATIC }
      );
      const resData = response.data?.data || response.data;
      setPlatformData(resData);

      const coachArray = resData?.rake || resData?.coaches || [];
      setSelectedCoach(coachArray.find((c) => c.hasSeats) || coachArray[0] || null);
    } catch (err) {
      const parsed = parseApiError(
        err,
        "Platform positioning is unavailable for this station."
      );
      setError(parsed.message);
    } finally {
      setLoadingPlatform(false);
    }
  }, []);

  const fetchTrainHalts = useCallback(
    async (rawNumber, autoStation = "") => {
      const num = extractTrainNumber(rawNumber);
      if (!num) {
        setError("Please select or enter a valid train number.");
        return;
      }

      setLoadingSchedule(true);
      setError("");
      setStationsList([]);
      setSelectedStation("");
      setPlatformData(null);
      setSelectedCoach(null);
      setTrainMeta(null);

      try {
        // Use lightweight schedule endpoint instead of /live so non-running trains work too!
        const response = await cachedGet(
          `/trains/${encodeURIComponent(num)}?haltsOnly=true`,
          { ttlMs: CACHE_TTL.STATIC }
        );
        const routeData = response.data?.data?.route || [];
        const trainInfo = response.data?.data?.train;

        if (!routeData.length) {
          setError("No halting stations found for this train.");
          return;
        }

        const normalized = routeData.map((r) => ({
          code: r.station?.code || r.stationCode,
          name: r.station?.name || r.stationName,
          platform: r.platform,
          isReversal: Boolean(r.isReversal),
        }));

        setStationsList(normalized);
        setTrainMeta(trainInfo);
        setActiveTrainNum(num);
        setSearchParams({ train: num }, { replace: true });

        const targetCode =
          autoStation && normalized.some((s) => s.code === autoStation)
            ? autoStation
            : normalized[0]?.code;
        if (targetCode) {
          fetchPlatform(num, targetCode);
        }
      } catch (err) {
        const parsed = parseApiError(err, "Unable to retrieve train halts.");
        setError(parsed.message);
      } finally {
        setLoadingSchedule(false);
      }
    },
    [fetchPlatform, setSearchParams]
  );

  useEffect(() => {
    if (!initialTrain) return;
    const t = setTimeout(() => fetchTrainHalts(initialTrain, initialStation), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const coaches = platformData?.rake || platformData?.coaches || [];
  const platformNo =
    platformData?.platform || platformData?.station?.platform || "";
  const stationTitle =
    platformData?.stationName || platformData?.station?.name || "";
  const stationCode =
    platformData?.stationCode || platformData?.station?.code || selectedStation;

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 flex flex-col">
      <div className="fixed inset-0 z-0 pointer-events-none rail-grid-bg opacity-70" />
      <AppHeader />

      <main className="relative z-10 flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-8 w-full">
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/25 text-rose-400 text-[10px] font-mono font-bold uppercase tracking-wider mb-2">
            <FaMapMarkerAlt className="w-2.5 h-2.5" />
            Station Platform Radar
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Platform Coach Position
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Check exact platform number, coach halt order &amp; loco reversal at any station along the route.
          </p>
        </div>

        {/* Step 1 + Step 2 Search Deck */}
        <div className="mb-6 p-4 rounded-2xl bg-[#0d1320]/95 border border-slate-700/80 shadow-xl space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchTrainHalts(trainNumber);
            }}
            className="flex flex-col sm:flex-row items-stretch gap-2"
          >
            <div className="flex-1 bg-slate-950/70 border border-slate-800 rounded-xl px-1 flex items-center">
              <TrainSearchInput
                trainNumber={trainNumber}
                setTrainNumber={setTrainNumber}
                onSelectTrain={(t) => fetchTrainHalts(t.number)}
                placeholder="Step 1: Search train name or number (e.g. 12301)..."
              />
            </div>

            <button
              type="submit"
              disabled={loadingSchedule}
              className="h-11 px-6 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-50 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <FaSearch className="w-3.5 h-3.5" />
              <span>Find Halts</span>
            </button>
          </form>

          {stationsList.length > 0 && (
            <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center gap-3">
              <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 shrink-0 flex items-center gap-1.5">
                <FaMapMarkerAlt className="text-rose-400" />
                Step 2: Select Station
              </label>
              <div className="relative flex-1">
                <select
                  value={selectedStation}
                  onChange={(e) => fetchPlatform(activeTrainNum, e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-white appearance-none cursor-pointer focus:outline-none focus:border-rose-500/60"
                >
                  {stationsList.map((stn) => (
                    <option key={stn.code} value={stn.code}>
                      {stn.name} ({stn.code})
                      {stn.platform ? ` — PF ${stn.platform}` : ""}
                      {stn.isReversal ? " • Reversal" : ""}
                    </option>
                  ))}
                </select>
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500 text-[10px]">
                  ▼
                </span>
              </div>
            </div>
          )}
        </div>

        {loadingSchedule && <Loading message="Loading halting stations..." />}
        {loadingPlatform && <Loading message="Fetching platform coach order..." />}

        {error && !loadingSchedule && !loadingPlatform && (
          <ErrorDisplay
            title="Platform Data Unavailable"
            message={error}
            onRetry={() =>
              selectedStation
                ? fetchPlatform(activeTrainNum, selectedStation)
                : fetchTrainHalts(trainNumber)
            }
          />
        )}

        {!platformData && !loadingSchedule && !loadingPlatform && !error && (
          <SearchEmptyState
            icon={FaMapMarkerAlt}
            title="Find exact coach position on the platform"
            subtitle="Select a popular train below or search above to load halting stations, platform numbers & loco reversal order."
            accentClass="from-rose-400 to-pink-500"
            onSelectSuggestion={(item) => {
              setTrainNumber(item.number);
              fetchTrainHalts(item.number);
            }}
          />
        )}

        <AnimatePresence>
          {platformData && !loadingPlatform && !error && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-5"
            >
              {/* Station Header Card */}
              <div className="rounded-2xl border border-slate-800/90 bg-[#0b101b]/95 p-5 sm:p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-rose-500/12 border border-rose-500/30 flex items-center justify-center text-rose-400 text-xl shrink-0">
                    <FaTrain />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                        {platformData.trainName || trainMeta?.name || "Express Train"}
                      </h2>
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-rose-500/12 border border-rose-500/30 text-rose-300">
                        #{platformData.trainNumber || activeTrainNum}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Halting at{" "}
                      <strong className="text-white">
                        {stationTitle} ({stationCode})
                      </strong>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="px-4 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono text-sm font-extrabold flex items-center gap-2">
                    <FaMapMarkerAlt className="text-amber-400" />
                    <span>
                      {platformNo ? `PLATFORM ${platformNo}` : "PF NOT ASSIGNED"}
                    </span>
                  </div>
                  {platformData.reversal && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-mono font-bold">
                      <FaExchangeAlt /> REVERSAL POINT
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 text-xs font-mono font-bold">
                    <FaLayerGroup /> {coaches.length} Cars
                  </span>
                </div>
              </div>

              <TrainRakeViewer
                coaches={coaches}
                blueprints={platformData.blueprints}
                selectedCoach={selectedCoach}
                onSelectCoach={setSelectedCoach}
                platformNumber={platformNo}
                stationName={`${stationTitle} (${stationCode})`}
                reversal={Boolean(platformData.reversal)}
                trainName={platformData.trainName || trainMeta?.name || ""}
                trainNumber={platformData.trainNumber || activeTrainNum}
                accent="rose"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
}
