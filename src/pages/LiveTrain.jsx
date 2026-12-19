import { useState, useEffect, useMemo, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaTrain,
  FaSearch,
  FaClock,
  FaTachometerAlt,
  FaMapMarkerAlt,
  FaExclamationTriangle,
  FaCheckCircle,
  FaSync,
  FaRoute,
  FaBolt,
  FaExchangeAlt,
  FaArrowRight,
  FaFlagCheckered,
  FaCircle,
  FaCamera,
  FaCalendarAlt,
  FaCouch,
  FaChartBar,
} from "react-icons/fa";
import fetchApi, {
  cachedGet,
  CACHE_TTL,
  extractTrainNumber,
  parseApiError,
  formatTime12,
  formatDuration,
  formatShortDate,
  withLang,
} from "../utils/api.js";
import { useLanguage } from "../context/LanguageContext.jsx";
import AppHeader from "../components/AppHeader.jsx";
import Loading from "../components/Loading.jsx";
import Footer from "../components/Footer.jsx";
import ErrorDisplay from "../components/ErrorDisplay.jsx";
import TrainPhotoBanner from "../components/TrainPhotoBanner.jsx";
import FavoriteButton from "../components/FavoriteButton.jsx";
import { downloadTrainSnapshot } from "../utils/snapshotCard.js";
import TrainSearchInput from "../components/TrainSearchInput.jsx";
import WeatherWidget from "../components/WeatherWidget.jsx";
import SearchEmptyState from "../components/SearchEmptyState.jsx";

const QUICK_TRAINS = ["12301", "12951", "22436", "12002"];

const formatStationStatus = (status) => {
  if (!status) return "Scheduled";
  const s = String(status).toLowerCase();
  if (s === "departed") return "Departed";
  if (s === "arrived" || s === "at-station" || s === "halt") return "At Station";
  if (s === "running") return "Running";
  if (s === "upcoming") return "Upcoming";
  return s.charAt(0).toUpperCase() + s.slice(1);
};

const DelayPill = ({ minutes }) => {
  if (minutes === null || minutes === undefined) return null;
  if (minutes > 0) {
    return (
      <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 text-rose-300">
        +{minutes}m
      </span>
    );
  }
  if (minutes < 0) {
    return (
      <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-500/30 text-sky-300">
        {Math.abs(minutes)}m early
      </span>
    );
  }
  return (
    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/12 border border-emerald-500/30 text-emerald-300">
      On time
    </span>
  );
};

export default function LiveTrain() {
  const { lang } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTrain = searchParams.get("train") || "";

  const [trainNumber, setTrainNumber] = useState(initialTrain);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState("");
  const [onlyRemaining, setOnlyRemaining] = useState(false);
  const [coords, setCoords] = useState({ src: null, dst: null });

  const fetchLiveStatus = useCallback(async (rawNumber, { silent = false } = {}) => {
    const num = extractTrainNumber(rawNumber);
    if (!num) {
      setError("Please select or enter a valid 4–5 digit train number.");
      return;
    }

    if (silent) {
      setRefreshing(true);
      setRefreshError("");
    } else {
      setLoading(true);
      setError("");
      setRefreshError("");
      setData(null);
    }

    try {
      const [response, schedRes] = await Promise.all([
        fetchApi.get(
          withLang(`/trains/${encodeURIComponent(num)}/live?haltsOnly=true`, lang)
        ),
        silent
          ? Promise.resolve(null)
          : cachedGet(`/trains/${encodeURIComponent(num)}?haltsOnly=true`, {
              ttlMs: CACHE_TTL.STATIC,
            }).catch(() => null),
      ]);
      setData(response.data?.data || null);
      if (schedRes?.data?.data?.train) {
        const st = schedRes.data.data.train;
        setCoords({
          src: st.source?.lat != null ? { lat: st.source.lat, lng: st.source.lng, name: st.source.name } : null,
          dst: st.destination?.lat != null ? { lat: st.destination.lat, lng: st.destination.lng, name: st.destination.name } : null,
        });
      }
      setSearchParams({ train: num }, { replace: true });
    } catch (err) {
      const parsed = parseApiError(err, "Unable to fetch live train status.");
      if (silent) {
        setRefreshError(parsed.message);
      } else {
        setError(parsed.message);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [lang, setSearchParams]);

  // Auto-load when navigated with ?train=12301, and refetch when language switches
  useEffect(() => {
    const activeNum = data?.trainNumber || initialTrain;
    if (!activeNum) return;
    const t = setTimeout(() => fetchLiveStatus(activeNum), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const route = useMemo(() => data?.route || [], [data]);
  const train = data?.train || {};
  const currentLoc = data?.currentLocation;
  const totalDistance = Number(train.distance) || 0;

  // Accurate progress using API's distanceFromOriginKm (handles non-halt passing stations!)
  const progress = useMemo(() => {
    if (!data) return 0;
    if (data.status === "completed" || data.status === "arrived") return 100;
    if (totalDistance > 0 && currentLoc?.distanceFromOriginKm !== undefined) {
      return Math.min(
        Math.max((currentLoc.distanceFromOriginKm / totalDistance) * 100, 0),
        100
      );
    }
    if (totalDistance > 0 && data.previousHalt?.distance !== undefined) {
      return Math.min(
        Math.max((data.previousHalt.distance / totalDistance) * 100, 0),
        100
      );
    }
    const lastDeparted = [...route]
      .reverse()
      .find((r) => r.status === "departed" || r.status === "arrived" || r.status === "at-station");
    if (totalDistance > 0 && lastDeparted?.distance !== undefined) {
      return Math.min(Math.max((lastDeparted.distance / totalDistance) * 100, 0), 100);
    }
    return 0;
  }, [data, totalDistance, currentLoc, route]);

  const isCompleted =
    data?.status === "completed" || data?.status === "arrived";
  const isNotRunning = data?.status === "not-running" || data?.isLive === false;

  // Match active halt using sequence number first, then stationCode
  const prevHaltCode = data?.previousHalt?.stationCode;
  const currentSeq = currentLoc?.sequence ?? data?.previousHalt?.sequence ?? -1;
  const activeHaltIdx = useMemo(() => {
    if (!route.length) return -1;
    const exactCode = currentLoc?.stationCode
      ? route.findIndex((r) => r.stationCode === currentLoc.stationCode)
      : -1;
    if (exactCode !== -1) return exactCode;

    if (prevHaltCode) {
      const prevIdx = route.findIndex((r) => r.stationCode === prevHaltCode);
      if (prevIdx !== -1) return prevIdx;
    }

    if (currentSeq >= 0) {
      let lastIdx = -1;
      route.forEach((r, i) => {
        if ((r.sequence ?? -1) <= currentSeq) lastIdx = i;
      });
      if (lastIdx !== -1) return lastIdx;
    }

    return route.findLastIndex(
      (r) =>
        r.status === "departed" ||
        r.status === "running" ||
        r.status === "arrived" ||
        r.status === "at-station"
    );
  }, [route, currentLoc, prevHaltCode, currentSeq]);

  // Display integer % — never show 100% while the train is still running!
  const displayProgress = isCompleted
    ? 100
    : Math.min(99, Math.floor(progress));

  const visibleStops = onlyRemaining
    ? route.filter((_, idx) => idx >= Math.max(0, activeHaltIdx))
    : route;

  const delayMinutes = data?.delayMinutes ?? 0;
  const delayBadge =
    delayMinutes > 0
      ? {
          label: `${delayMinutes} min late`,
          cls: "bg-rose-500/12 border-rose-500/35 text-rose-300",
          icon: FaExclamationTriangle,
        }
      : delayMinutes < 0
        ? {
            label: `${Math.abs(delayMinutes)} min early`,
            cls: "bg-sky-500/12 border-sky-500/35 text-sky-300",
            icon: FaCheckCircle,
          }
        : {
            label: "On Time",
            cls: "bg-emerald-500/12 border-emerald-500/35 text-emerald-300",
            icon: FaCheckCircle,
          };
  const DelayIcon = delayBadge.icon;

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 flex flex-col">
      <div className="fixed inset-0 z-0 pointer-events-none rail-grid-bg opacity-70" />
      <AppHeader />

      <main className="relative z-10 flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-8 w-full">
        {/* Title */}
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[10px] font-mono font-bold uppercase tracking-wider mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            Live Running Telemetry
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Live Train Status
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Real-time position, passing station, speed, delays &amp; actual vs scheduled timings.
          </p>
        </div>

        {/* Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchLiveStatus(trainNumber);
          }}
          className="mb-6 p-2 rounded-2xl bg-[#0d1320]/95 border border-slate-700/80 shadow-xl"
        >
          <div className="flex flex-col sm:flex-row items-stretch gap-2">
            <div className="flex-1 bg-slate-950/70 border border-slate-800 rounded-xl px-1 flex items-center">
              <TrainSearchInput
                trainNumber={trainNumber}
                setTrainNumber={setTrainNumber}
                onSelectTrain={(t) => fetchLiveStatus(t.number)}
                placeholder="Search train name or number (e.g. Rajdhani, 12301)..."
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-11 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <FaSearch className="w-3.5 h-3.5" />
              <span>Track Live</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-2 px-1">
            <span className="text-[10px] font-mono uppercase text-slate-500 mr-1">
              Quick try:
            </span>
            {QUICK_TRAINS.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => {
                  setTrainNumber(num);
                  fetchLiveStatus(num);
                }}
                className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-emerald-400 transition-colors cursor-pointer"
              >
                {num}
              </button>
            ))}
          </div>
        </form>

        {/* States */}
        {loading && <Loading message="Fetching live satellite position..." />}

        {error && !loading && (
          <ErrorDisplay
            title="Unable to Track Train"
            message={error}
            onRetry={() => fetchLiveStatus(trainNumber)}
          />
        )}

        {!data && !loading && !error && (
          <SearchEmptyState
            icon={FaTrain}
            title="Track any Indian Railways train live"
            subtitle="Search by train name or number above, or pick a popular train below for real-time position, speed, delays & weather."
            accentClass="from-emerald-400 to-teal-500"
            onSelectSuggestion={(item) => {
              setTrainNumber(item.number);
              fetchLiveStatus(item.number);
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
              {/* Refresh warning if background refresh failed */}
              {refreshError && (
                <div className="px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center justify-between gap-2">
                  <span>Live refresh failed: {refreshError}</span>
                  <button
                    type="button"
                    onClick={() => setRefreshError("")}
                    className="underline cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* Scenic Train-Family Photo Hero Banner + Pin + Share PNG */}
              <TrainPhotoBanner
                trainName={data.trainName || train.name}
                trainNumber={data.trainNumber || train.number}
                badge={train.type || "Live Tracking"}
                subtitle={`${train.source?.name || train.source?.code || ""} → ${
                  train.destination?.name || train.destination?.code || ""
                } • ${train.totalHalts || route.length} halts`}
                actions={
                  <>
                    <FavoriteButton
                      number={data.trainNumber || train.number}
                      name={data.trainName || train.name}
                      route={`${train.source?.code || ""} → ${train.destination?.code || ""}`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        downloadTrainSnapshot({
                          kind: "LIVE STATUS",
                          trainNumber: data.trainNumber || train.number,
                          trainName: data.trainName || train.name,
                          route: `${train.source?.name || train.source?.code || ""} → ${
                            train.destination?.name || train.destination?.code || ""
                          }`,
                          accent: "#10b981",
                          stats: [
                            {
                              label: "Current Delay",
                              value:
                                Number(data.overallDelayMinutes || 0) > 0
                                  ? `+${data.overallDelayMinutes} min`
                                  : "On Time",
                              color:
                                Number(data.overallDelayMinutes || 0) > 15
                                  ? "#fb7185"
                                  : "#34d399",
                            },
                            {
                              label: "Total Halts",
                              value: `${train.totalHalts || route.length}`,
                              color: "#38bdf8",
                            },
                            {
                              label: "Train Type",
                              value: train.type || "Express",
                              color: "#fcd34d",
                            },
                          ],
                          highlight: data.currentStationName
                            ? `Current: ${data.currentStationName} (${data.currentStationCode || ""})`
                            : "Live telemetry snapshot from Railo",
                        })
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-300/45 text-white rp-keep-white cursor-pointer transition-colors"
                    >
                      <FaCamera className="w-3 h-3 rp-keep-white" />
                      <span className="rp-keep-white">Share PNG</span>
                    </button>
                  </>
                }
              />

              {/* Hero Cockpit Card */}
              <div className="rounded-2xl border border-slate-800/90 bg-[#0b101b]/95 p-5 sm:p-6 shadow-2xl">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
                  <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-emerald-500/12 border border-emerald-500/30 flex items-center justify-center text-emerald-400 text-xl shrink-0">
                      <FaTrain />
                    </div>
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                          {data.trainName || train.name}
                        </h2>
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-emerald-500/12 border border-emerald-500/30 text-emerald-400">
                          #{data.trainNumber || train.number}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap text-xs text-slate-400 mt-1">
                        <span>{train.type || "Express"}</span>
                        <span className="text-slate-600">•</span>
                        <span>{train.totalHalts || route.length} halts</span>
                        {data.lastUpdatedAt && (
                          <>
                            <span className="text-slate-600">•</span>
                            <span className="font-mono text-slate-400">
                              Updated {formatTime12(data.lastUpdatedAt)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Status + Delay + Refresh */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-mono font-bold uppercase tracking-wider ${
                        isCompleted
                          ? "bg-sky-500/12 border-sky-500/30 text-sky-300"
                          : isNotRunning
                            ? "bg-slate-800 border-slate-700 text-slate-300"
                            : "bg-emerald-500/12 border-emerald-500/30 text-emerald-300"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isCompleted
                            ? "bg-sky-400"
                            : isNotRunning
                              ? "bg-slate-400"
                              : "bg-emerald-400 animate-ping"
                        }`}
                      />
                      {isCompleted
                        ? "Completed"
                        : isNotRunning
                          ? formatStationStatus(data.status)
                          : "Live"}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${delayBadge.cls}`}
                    >
                      <DelayIcon className="w-3 h-3" />
                      {delayBadge.label}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        fetchLiveStatus(data.trainNumber || trainNumber, {
                          silent: true,
                        })
                      }
                      disabled={refreshing}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
                      title="Refresh live status"
                    >
                      <FaSync
                        className={`w-3 h-3 ${refreshing ? "animate-spin text-emerald-400" : ""}`}
                      />
                      <span className="hidden sm:inline">Refresh</span>
                    </button>
                  </div>
                </div>

                {/* Progress Track Bar */}
                <div className="mt-6">
                  <div className="flex justify-between items-end gap-3 mb-4">
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 block">
                        Origin
                      </span>
                      <p className="text-sm sm:text-lg font-extrabold text-white truncate">
                        {train.source?.name}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="font-mono text-[11px] font-bold text-emerald-400">
                          {train.source?.code}
                        </span>
                        {data.startDate && (
                          <span className="font-mono text-[11px] text-slate-400 flex items-center gap-1">
                            <FaCalendarAlt className="w-2.5 h-2.5 text-slate-500" />
                            {formatShortDate(data.startDate, 1)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-center shrink-0">
                      <span className="font-mono text-xs sm:text-sm font-extrabold text-emerald-400 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25">
                        {displayProgress}%
                      </span>
                      {currentLoc?.distanceFromOriginKm !== undefined && (
                        <p className="text-[10px] font-mono text-slate-400 mt-1">
                          {Math.round(currentLoc.distanceFromOriginKm)} /{" "}
                          {Math.round(totalDistance)} km
                        </p>
                      )}
                    </div>

                    <div className="text-right min-w-0">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 block">
                        Destination
                      </span>
                      <p className="text-sm sm:text-lg font-extrabold text-white truncate">
                        {train.destination?.name}
                      </p>
                      <div className="flex items-center justify-end gap-2 mt-0.5">
                        {data.startDate && route.length > 0 && (
                          <span className="font-mono text-[11px] text-slate-400 flex items-center gap-1">
                            <FaCalendarAlt className="w-2.5 h-2.5 text-slate-500" />
                            {formatShortDate(
                              data.startDate,
                              route[route.length - 1]?.arrivalDay || 1
                            )}
                          </span>
                        )}
                        <span className="font-mono text-[11px] font-bold text-sky-400">
                          {train.destination?.code}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Rail Track Progress Indicator */}
                  <div className="relative h-2.5 bg-slate-800 rounded-full border border-slate-700/70">
                    <motion.div
                      initial={{ width: "0%" }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-400 shadow-[0_0_16px_rgba(16,185,129,0.5)]"
                    />
                    <motion.div
                      initial={{ left: "0%" }}
                      animate={{ left: `${progress}%` }}
                      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-10"
                    >
                      <div className="w-8 h-8 rounded-full bg-[#0b101b] border-2 border-emerald-400 flex items-center justify-center text-emerald-400 shadow-[0_0_16px_rgba(16,185,129,0.75)]">
                        <FaTrain className="w-3.5 h-3.5" />
                      </div>
                    </motion.div>
                  </div>
                </div>

                {/* Current Location Radar Panel */}
                {currentLoc && (
                  <div className="mt-7 p-4 sm:p-5 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-rose-500/12 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                        <FaMapMarkerAlt className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-wider text-rose-400">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />
                          <span>
                            {currentLoc.isHalt
                              ? "Currently At Halt Station"
                              : "Passing Between Stations (Non-Halt)"}
                          </span>
                        </div>
                        <h3 className="text-lg font-extrabold text-white mt-0.5">
                          {currentLoc.stationName}{" "}
                          <span className="font-mono text-sm font-bold text-emerald-400">
                            ({currentLoc.stationCode})
                          </span>
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Status: <strong className="text-slate-200">{formatStationStatus(currentLoc.status)}</strong>
                          {currentLoc.distanceFromLastStationKm > 0 && (
                            <>
                              {" "}•{" "}
                              <strong className="font-mono text-slate-200">
                                {currentLoc.distanceFromLastStationKm.toFixed(1)} km ahead
                              </strong>
                            </>
                          )}
                          {currentLoc.speedKmh > 0 && (
                            <>
                              {" "}• Speed:{" "}
                              <strong className="font-mono text-emerald-300">
                                {currentLoc.speedKmh} km/h
                              </strong>
                            </>
                          )}
                          {data.trackingMode && (
                            <>
                              {" "}• Mode:{" "}
                              <span className="capitalize text-slate-300">
                                {data.trackingMode}
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Next Halt Card */}
                    {data.nextHalt && !isCompleted ? (
                      <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#0d1320] border border-slate-800 shrink-0">
                        <div>
                          <span className="text-[9px] font-mono uppercase tracking-wider text-slate-500 block">
                            Next Halt
                          </span>
                          <p className="text-sm font-bold text-emerald-300">
                            {data.nextHalt.stationName} ({data.nextHalt.stationCode})
                          </p>
                        </div>
                        <FaArrowRight className="w-3 h-3 text-slate-600" />
                        <div className="text-right font-mono">
                          <span className="text-xs font-bold text-white block">
                            {currentLoc.distanceFromOriginKm !== undefined &&
                            data.nextHalt.distance !== undefined
                              ? `${Math.max(
                                  0,
                                  Math.round(
                                    data.nextHalt.distance -
                                      currentLoc.distanceFromOriginKm
                                  )
                                )} km left`
                              : `${data.nextHalt.distance} km`}
                          </span>
                        </div>
                      </div>
                    ) : isCompleted ? (
                      <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                        <FaFlagCheckered />
                        <span>Arrived at Destination</span>
                      </div>
                    ) : null}
                  </div>
                )}

                {/* Metrics Row */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mt-5">
                  {[
                    { icon: FaRoute, label: "Distance", val: `${train.distance || "—"} km` },
                    { icon: FaTachometerAlt, label: "Avg Speed", val: `${train.avgSpeed || "—"} km/h` },
                    { icon: FaClock, label: "Duration", val: formatDuration(train.duration) },
                    { icon: FaBolt, label: "Max Speed", val: `${train.maxSpeed || "—"} km/h` },
                    {
                      icon: FaTachometerAlt,
                      label: "Live Speed",
                      val:
                        typeof currentLoc?.speedKmh === "number" && currentLoc.speedKmh > 0
                          ? `${currentLoc.speedKmh} km/h`
                          : "—",
                    },
                    { icon: FaExchangeAlt, label: "Return #", val: train.returnTrain || "N/A" },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80"
                    >
                      <div className="flex items-center gap-1.5 text-slate-500 text-[10px] font-mono uppercase tracking-wider mb-1">
                        <m.icon className="w-2.5 h-2.5" />
                        <span>{m.label}</span>
                      </div>
                      <p className="font-mono font-bold text-sm text-white">{m.val}</p>
                    </div>
                  ))}
                </div>

                {/* Live Weather & Fog Alerts (Open-Meteo — free, no key) */}
                {(coords.src || coords.dst) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">
                    {coords.src && (
                      <WeatherWidget
                        stationLabel={`Origin • ${train.source?.name || coords.src.name}`}
                        lat={coords.src.lat}
                        lng={coords.src.lng}
                      />
                    )}
                    {coords.dst && (
                      <WeatherWidget
                        stationLabel={`Destination • ${train.destination?.name || coords.dst.name}`}
                        lat={coords.dst.lat}
                        lng={coords.dst.lng}
                      />
                    )}
                  </div>
                )}

                {/* Cross-links for this train */}
                <div className="flex flex-wrap items-center gap-2 mt-5 pt-4 border-t border-slate-800/80">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mr-1">
                    More for #{data.trainNumber}:
                  </span>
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
                    <FaRoute className="w-3 h-3" /> Route Map
                  </Link>
                  <Link
                    to={`/coaches?train=${data.trainNumber}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-amber-300 transition-colors"
                  >
                    <FaCouch className="w-3 h-3" /> Coaches
                  </Link>
                  <Link
                    to={`/platform?train=${data.trainNumber}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 transition-colors"
                  >
                    <FaMapMarkerAlt className="w-3 h-3" /> Platform
                  </Link>
                  <Link
                    to={`/delay?train=${data.trainNumber}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-amber-200 transition-colors"
                  >
                    <FaChartBar className="w-3 h-3" /> Delay Stats
                  </Link>
                </div>
              </div>

              {/* Station Timeline */}
              <div className="rounded-2xl border border-slate-800/90 bg-[#0b101b]/95 p-5 sm:p-6 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                  <div>
                    <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
                      <FaRoute className="text-emerald-400 w-4 h-4" />
                      <span>Journey Timeline</span>
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        ({visibleStops.length} halts)
                      </span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Shows scheduled vs actual / predicted times and live delay per station
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setOnlyRemaining((v) => !v)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer self-start sm:self-auto ${
                      onlyRemaining
                        ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                        : "bg-slate-900 border-slate-700 text-slate-300 hover:text-white"
                    }`}
                  >
                    {onlyRemaining ? "Showing Remaining Halts" : "Hide Passed Halts"}
                  </button>
                </div>

                <div className="relative space-y-2.5">
                  {visibleStops.map((stop) => {
                    const originalIdx = route.indexOf(stop);
                    const isFirst = originalIdx === 0;
                    const isLast = originalIdx === route.length - 1;
                    const isCurrent = originalIdx === activeHaltIdx && !isCompleted;
                    const isPassed = originalIdx < activeHaltIdx || (isCompleted && !isLast);

                    return (
                      <div
                        key={`${stop.stationCode}-${stop.sequence}`}
                        className="relative pl-9"
                      >
                        {/* Vertical rail line */}
                        {!isLast && (
                          <div
                            className={`absolute left-[11px] top-6 -bottom-4 w-0.5 ${
                              isPassed ? "bg-emerald-500/60" : "bg-slate-800"
                            }`}
                          />
                        )}

                        {/* Node dot */}
                        <div
                          className={`absolute left-1 top-5 w-4 h-4 rounded-full border-2 flex items-center justify-center z-10 ${
                            isCurrent
                              ? "bg-rose-500 border-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.85)] animate-pulse"
                              : isPassed
                                ? "bg-emerald-500 border-emerald-300"
                                : isLast
                                  ? "bg-sky-500 border-sky-300"
                                  : "bg-slate-800 border-slate-600"
                          }`}
                        />

                        <div
                          className={`p-4 rounded-xl border transition-colors ${
                            isCurrent
                              ? "bg-rose-500/8 border-rose-500/40"
                              : isPassed
                                ? "bg-slate-950/50 border-slate-800/70 opacity-85"
                                : "bg-slate-950/80 border-slate-800 hover:border-slate-700"
                          }`}
                        >
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                            {/* Left: Station */}
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`font-bold text-sm sm:text-base ${
                                    isCurrent ? "text-rose-300" : "text-white"
                                  }`}
                                >
                                  {stop.stationName}
                                </span>
                                <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-emerald-400">
                                  {stop.stationCode}
                                </span>
                                {stop.platform && (
                                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/12 border border-amber-500/30 text-amber-300">
                                    PF {stop.platform}
                                  </span>
                                )}
                                {isCurrent && (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300">
                                    <FaCircle className="w-1.5 h-1.5 animate-ping" />
                                    {formatStationStatus(stop.status)}
                                  </span>
                                )}
                                {stop.provenance === "predicted" && !isPassed && (
                                  <span className="text-[10px] font-mono text-slate-500">
                                    ETA
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-3 flex-wrap mt-1 text-[11px] font-mono text-slate-400">
                                <span>{stop.distance ?? 0} km</span>
                                {stop.arrivalDay && (
                                  <span>Day {stop.arrivalDay}</span>
                                )}
                                {stop.speedToNextStationKmph > 0 && !isLast && (
                                  <span className="text-sky-400/90">
                                    → {stop.speedToNextStationKmph} km/h avg
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Right: Scheduled vs Actual / Predicted */}
                            <div className="flex flex-wrap items-center gap-4 text-xs font-mono shrink-0">
                              {!isFirst && (
                                <div className="min-w-[115px]">
                                  <span className="text-[9px] uppercase tracking-wider text-slate-500 block">
                                    Arrival {stop.arrivalDay ? `(${formatShortDate(data.startDate, stop.arrivalDay)})` : ""}
                                  </span>
                                  <div className="flex items-center gap-1.5 mt-0.5">
                                    <span className="font-bold text-white">
                                      {formatTime12(stop.actualArrival || stop.scheduledArrival) || "—"}
                                    </span>
                                    <DelayPill minutes={stop.delayArrival} />
                                  </div>
                                  {stop.actualArrival &&
                                    stop.scheduledArrival &&
                                    stop.delayArrival !== 0 && (
                                      <span className="text-[10px] text-slate-500 line-through">
                                        Sch {formatTime12(stop.scheduledArrival)}
                                      </span>
                                    )}
                                </div>
                              )}

                              {!isLast && (
                                <div className="min-w-[115px] md:border-l md:border-slate-800 md:pl-4">
                                  <span className="text-[9px] uppercase tracking-wider text-slate-500 block">
                                    Departure {stop.departureDay ? `(${formatShortDate(data.startDate, stop.departureDay)})` : ""}
                                  </span>
                                  <div className="flex items-center gap-1.5 mt-0.5">
                                    <span className="font-bold text-emerald-300">
                                      {formatTime12(stop.actualDeparture || stop.scheduledDeparture) || "—"}
                                    </span>
                                    <DelayPill minutes={stop.delayDeparture} />
                                  </div>
                                  {stop.actualDeparture &&
                                    stop.scheduledDeparture &&
                                    stop.delayDeparture !== 0 && (
                                      <span className="text-[10px] text-slate-500 line-through">
                                        Sch {formatTime12(stop.scheduledDeparture)}
                                      </span>
                                    )}
                                </div>
                              )}
                            </div>
                          </div>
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
