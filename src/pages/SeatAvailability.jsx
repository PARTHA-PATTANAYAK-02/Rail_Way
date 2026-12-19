import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaTrain,
  FaSearch,
  FaCalendarAlt,
  FaCheckCircle,
  FaExclamationTriangle,
  FaTimesCircle,
  FaUserFriends,
  FaLayerGroup,
  FaArrowRight,
  FaBolt,
  FaChevronDown,
  FaChevronUp,
  FaRupeeSign,
} from "react-icons/fa";
import fetchApi, {
  extractTrainNumber,
  parseApiError,
} from "../utils/api.js";
import {
  fetchRapidSeatAvailability,
  hasRapidApi,
} from "../utils/rapidApi.js";
import AppHeader from "../components/AppHeader.jsx";
import Loading from "../components/Loading.jsx";
import Footer from "../components/Footer.jsx";
import ErrorDisplay from "../components/ErrorDisplay.jsx";
import TrainSearchInput from "../components/TrainSearchInput.jsx";
import SearchEmptyState from "../components/SearchEmptyState.jsx";

const TRAIN_CLASSES = [
  { code: "1A", name: "AC First Class (1A)" },
  { code: "2A", name: "AC 2 Tier (2A)" },
  { code: "3A", name: "AC 3 Tier (3A)" },
  { code: "3E", name: "AC 3 Economy (3E)" },
  { code: "CC", name: "AC Chair Car (CC)" },
  { code: "EC", name: "Exec. Chair Car (EC)" },
  { code: "EA", name: "Anubhuti Class (EA)" },
  { code: "SL", name: "Sleeper Class (SL)" },
  { code: "2S", name: "Second Sitting (2S)" },
  { code: "FC", name: "First Class (FC)" },
];

const QUOTAS = [
  { code: "GN", name: "General Quota (GN)" },
  { code: "TQ", name: "Tatkal Quota (TQ)" },
  { code: "PT", name: "Premium Tatkal (PT)" },
  { code: "LD", name: "Ladies Quota (LD)" },
  { code: "SS", name: "Senior Citizen (SS)" },
];

const parseSeatStatus = (statusStr = "", statusCode = "", item = {}) => {
  const raw = String(statusStr || "").toUpperCase().trim();
  const code = String(statusCode || "").toUpperCase().trim();

  if (code.includes("AVAIL") || raw.includes("AVAIL") || raw.includes("CURR_AVBL")) {
    const count = parseInt(item.availableSeats || raw.replace(/[^0-9]/g, "") || "0", 10);
    return {
      type: "AVAILABLE",
      rawCode: raw || "AVAILABLE",
      statusLabel: "AVAILABLE",
      displayTitle: count ? `${count} Seats Available` : "Seats Available",
      summarySubtitle: "Instant booking • Confirmed berth allotted",
      plainMeaning: "A direct confirmed berth or seat will be assigned upon booking.",
      boarding: "Full Berth Guaranteed",
      chartPolicy: "Coach & berth numbers are allotted when the chart is prepared.",
      accentText: "text-emerald-400",
      badgeStyle: "bg-emerald-500/12 text-emerald-300 border-emerald-500/30",
      borderStyle: "border-slate-800 hover:border-emerald-500/40",
      icon: FaCheckCircle,
    };
  }

  if (code.includes("RAC") || raw.includes("RAC")) {
    const parts = raw.split("/").map((s) => s.replace(/[^0-9]/g, "").trim());
    const current = parts[1] || parts[0] || "—";
    return {
      type: "RAC",
      rawCode: raw || "RAC",
      statusLabel: "RAC",
      displayTitle: `RAC #${current}`,
      summarySubtitle: "Boarding allowed • Shared Lower Berth",
      plainMeaning:
        "You may board legally with a shared Lower Berth. It upgrades automatically as passengers cancel.",
      boarding: "Shared Side Lower Berth",
      chartPolicy: "Automatically upgrades to Confirmed on cancellations.",
      accentText: "text-amber-400",
      badgeStyle: "bg-amber-500/12 text-amber-300 border-amber-500/30",
      borderStyle: "border-slate-800 hover:border-amber-500/40",
      icon: FaExclamationTriangle,
    };
  }

  if (code.includes("REGRET") || raw.includes("REGRET") || raw.includes("NOT AVAILABLE")) {
    return {
      type: "REGRET",
      rawCode: raw || "REGRET",
      statusLabel: "CLOSED",
      displayTitle: "Booking Closed",
      summarySubtitle: "Waitlist limit reached • No new bookings",
      plainMeaning: "The waiting list cap is full for this date.",
      boarding: "No Boarding Allowed",
      chartPolicy: "Try another date, class, or Tatkal quota.",
      accentText: "text-rose-400",
      badgeStyle: "bg-rose-500/12 text-rose-300 border-rose-500/30",
      borderStyle: "border-slate-800 hover:border-rose-500/40",
      icon: FaTimesCircle,
    };
  }

  let queueName = "General Waitlist (GNWL)";
  if (raw.includes("RLWL")) queueName = "Remote Location Waitlist (RLWL)";
  else if (raw.includes("PQWL")) queueName = "Pooled Quota Waitlist (PQWL)";
  else if (raw.includes("TQWL")) queueName = "Tatkal Waitlist (TQWL)";

  const parts = raw.split("/").map((s) => s.replace(/[^0-9]/g, "").trim());
  const currentWL = parts[1] || item.waitlistNumber || parts[0] || "—";

  return {
    type: "WAITLIST",
    rawCode: raw || "WL",
    statusLabel: "WAITLIST",
    displayTitle: `Waitlist #${currentWL}`,
    summarySubtitle: queueName,
    plainMeaning: `You are #${currentWL} in queue. Cancellations move you toward RAC and Confirmation.`,
    boarding: "Not allowed if still WL after chart prep",
    chartPolicy: "Automatic refund for e-tickets remaining waitlisted after chart prep.",
    accentText: "text-rose-400",
    badgeStyle: "bg-rose-500/12 text-rose-300 border-rose-500/30",
    borderStyle: "border-slate-800 hover:border-rose-500/40",
    icon: FaTimesCircle,
  };
};

export default function SeatAvailability() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTrain = searchParams.get("train") || "";

  const [trainNumber, setTrainNumber] = useState(initialTrain);
  const [activeTrainNum, setActiveTrainNum] = useState("");
  const [stationsList, setStationsList] = useState([]);
  const [trainMeta, setTrainMeta] = useState(null);

  const [sourceStation, setSourceStation] = useState("");
  const [destinationStation, setDestinationStation] = useState("");
  const [journeyDate, setJourneyDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  });
  const [classCode, setClassCode] = useState("3A");
  const [quotaCode, setQuotaCode] = useState("GN");

  const [seatData, setSeatData] = useState(null);
  const [errorObj, setErrorObj] = useState(null);
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [expandedIndex, setExpandedIndex] = useState(null);

  const fetchHalts = useCallback(
    async (rawNumber) => {
      const num = extractTrainNumber(rawNumber);
      if (!num) {
        setErrorObj({ message: "Please select or enter a valid train number." });
        return;
      }

      setLoadingSchedule(true);
      setErrorObj(null);
      setStationsList([]);
      setSourceStation("");
      setDestinationStation("");
      setSeatData(null);
      setTrainMeta(null);
      setExpandedIndex(null);

      try {
        const response = await fetchApi.get(
          `/trains/${encodeURIComponent(num)}?haltsOnly=true`
        );
        const routeData = response.data?.data?.route || [];
        const trainInfo = response.data?.data?.train;

        if (!routeData.length) {
          setErrorObj({ message: "No halting stations found for this train." });
          return;
        }

        const normalized = routeData.map((r) => ({
          code: r.station?.code || r.stationCode,
          name: r.station?.name || r.stationName,
        }));

        setStationsList(normalized);
        setTrainMeta(trainInfo);
        setActiveTrainNum(num);
        setSearchParams({ train: num }, { replace: true });

        if (normalized.length >= 2) {
          setSourceStation(normalized[0].code);
          setDestinationStation(normalized[normalized.length - 1].code);
        }

        const validClasses = trainInfo?.availableClasses || trainInfo?.classes || [];
        if (validClasses.length > 0 && !validClasses.includes(classCode)) {
          setClassCode(validClasses[0]);
        }
      } catch (err) {
        setErrorObj(parseApiError(err, "Unable to load train route."));
      } finally {
        setLoadingSchedule(false);
      }
    },
    [classCode, setSearchParams]
  );

  useEffect(() => {
    if (!initialTrain) return;
    const t = setTimeout(() => fetchHalts(initialTrain), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSeatForecast = async (e) => {
    if (e) e.preventDefault();
    if (!sourceStation || !destinationStation) {
      setErrorObj({ message: "Please select both boarding and destination stations." });
      return;
    }

    setLoadingSeats(true);
    setErrorObj(null);
    setSeatData(null);
    setExpandedIndex(null);

    try {
      // 1. Primary live feed via RapidAPI irctc1 v2 (returns live GNWL + prediction % + exact charges!)
      if (hasRapidApi) {
        try {
          const rs = await fetchRapidSeatAvailability({
            trainNo: activeTrainNum,
            fromCode: sourceStation,
            toCode: destinationStation,
            date: journeyDate,
            classCode,
            quotaCode,
          });
          setSeatData(rs);
          setLoadingSeats(false);
          return;
        } catch (rapidErr) {
          // Only fall through to RailRadar if RapidAPI fails
          console.warn("RapidAPI seat check fallback:", rapidErr.message);
        }
      }

      // 2. Fallback to RailRadar /seats
      const params = new URLSearchParams({
        journeyDate,
        source: sourceStation,
        destination: destinationStation,
        classCode,
        quotaCode,
      });
      const response = await fetchApi.get(
        `/trains/${encodeURIComponent(activeTrainNum)}/seats?${params}`
      );
      setSeatData(response.data?.data || response.data);
    } catch (err) {
      setErrorObj(parseApiError(err, "Unable to fetch live seat availability."));
    } finally {
      setLoadingSeats(false);
    }
  };

  const sourceIdx = stationsList.findIndex((s) => s.code === sourceStation);
  const destOptions =
    sourceIdx !== -1 ? stationsList.slice(sourceIdx + 1) : stationsList.slice(1);

  const calendar =
    seatData?.calendar ||
    (seatData?.avlDayList || []).map((item) => ({
      date: item.availablityDate,
      status: item.availablityStatus,
      statusCode: item.availablityStatus?.includes("AVAIL")
        ? "AVAILABLE"
        : item.availablityStatus?.includes("RAC")
          ? "RAC"
          : "WAITLIST",
      isAvailable: item.availablityStatus?.includes("AVAIL"),
    }));

  const availClasses = trainMeta?.availableClasses || trainMeta?.classes || [];
  const displayedClasses =
    availClasses.length > 0
      ? TRAIN_CLASSES.filter((c) => availClasses.includes(c.code))
      : TRAIN_CLASSES;

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 flex flex-col">
      <div className="fixed inset-0 z-0 pointer-events-none rail-grid-bg opacity-70" />
      <AppHeader />

      <main className="relative z-10 flex-1 max-w-5xl mx-auto px-4 sm:px-6 py-8 w-full">
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-teal-500/10 border border-teal-500/25 text-teal-400 text-[10px] font-mono font-bold uppercase tracking-wider mb-2">
            <FaCalendarAlt className="w-2.5 h-2.5" />
            Live IRCTC Seat Forecast
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Seat Availability
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Live availability, WL confirmation probability % &amp; ticket fare via RapidAPI IRCTC v2.
          </p>
        </div>

        {/* Search Panel */}
        <div className="mb-6 p-4 sm:p-5 rounded-2xl bg-[#0d1320]/95 border border-slate-700/80 shadow-xl space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchHalts(trainNumber);
            }}
            className="flex flex-col sm:flex-row items-stretch gap-2"
          >
            <div className="flex-1 bg-slate-950/70 border border-slate-800 rounded-xl px-1 flex items-center">
              <TrainSearchInput
                trainNumber={trainNumber}
                setTrainNumber={setTrainNumber}
                onSelectTrain={(t) => fetchHalts(t.number)}
                placeholder="Step 1: Search train name or number (e.g. 12301)..."
              />
            </div>

            <button
              type="submit"
              disabled={loadingSchedule}
              className="h-11 px-6 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <FaSearch className="w-3.5 h-3.5" />
              <span>Load Route</span>
            </button>
          </form>

          {stationsList.length > 0 && (
            <form
              onSubmit={handleSeatForecast}
              className="pt-4 border-t border-slate-800 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block mb-1">
                    Boarding Station
                  </label>
                  <select
                    value={sourceStation}
                    onChange={(e) => {
                      const nextSrc = e.target.value;
                      setSourceStation(nextSrc);
                      const ni = stationsList.findIndex((s) => s.code === nextSrc);
                      const di = stationsList.findIndex((s) => s.code === destinationStation);
                      if (di <= ni && ni < stationsList.length - 1) {
                        setDestinationStation(stationsList[ni + 1].code);
                      }
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
                  >
                    {stationsList.slice(0, -1).map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block mb-1">
                    Destination Station
                  </label>
                  <select
                    value={destinationStation}
                    onChange={(e) => setDestinationStation(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
                  >
                    {destOptions.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-1">
                    <FaCalendarAlt className="text-amber-400" /> Date
                  </label>
                  <input
                    type="date"
                    value={journeyDate}
                    onChange={(e) => setJourneyDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-1">
                    <FaLayerGroup className="text-sky-400" /> Class
                  </label>
                  <select
                    value={classCode}
                    onChange={(e) => setClassCode(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
                  >
                    {displayedClasses.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-1">
                    <FaUserFriends className="text-rose-400" /> Quota
                  </label>
                  <select
                    value={quotaCode}
                    onChange={(e) => setQuotaCode(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
                  >
                    {QUOTAS.map((q) => (
                      <option key={q.code} value={q.code}>
                        {q.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={loadingSeats}
                className="w-full h-11 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <FaBolt className="w-3.5 h-3.5" />
                <span>Check Live Seat Availability</span>
              </button>
            </form>
          )}
        </div>

        {loadingSchedule && <Loading message="Loading train route..." />}
        {loadingSeats && <Loading message="Checking live IRCTC seat availability..." />}

        {errorObj && !loadingSchedule && !loadingSeats && (
          <ErrorDisplay
            title={errorObj.isPlanRestricted ? "Paid API Plan Required" : "Availability Error"}
            badge={errorObj.isPlanRestricted ? "HTTP 403" : undefined}
            message={errorObj.message}
            variant={errorObj.isPlanRestricted ? "locked" : "error"}
            onRetry={
              activeTrainNum && sourceStation
                ? handleSeatForecast
                : () => fetchHalts(trainNumber)
            }
          />
        )}

        {!stationsList.length && !seatData && !loadingSchedule && !loadingSeats && !errorObj && (
          <SearchEmptyState
            icon={FaCalendarAlt}
            title="Check live seat availability & WL prediction"
            subtitle="Pick a train below or search above to load its route, then check live seats, confirmation % and fares across quotas."
            accentClass="from-teal-400 to-emerald-500"
            onSelectSuggestion={(item) => {
              setTrainNumber(item.number);
              fetchHalts(item.number);
            }}
          />
        )}

        <AnimatePresence>
          {seatData && !loadingSeats && !errorObj && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div className="rounded-2xl border border-slate-800 bg-[#0b101b]/95 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-teal-500/12 border border-teal-500/30 flex items-center justify-center text-teal-400">
                    <FaTrain />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-extrabold text-white">
                        {seatData.trainName || trainMeta?.name} #{seatData.trainNumber || activeTrainNum}
                      </h2>
                      {seatData.source === "rapidapi" && (
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 uppercase">
                          Live IRCTC
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 font-mono flex items-center gap-1.5 mt-0.5">
                      <span className="text-emerald-300">{sourceStation}</span>
                      <FaArrowRight className="w-2.5 h-2.5 text-slate-600" />
                      <span className="text-sky-300">{destinationStation}</span>
                      <span>• {seatData.classCode || classCode} • {quotaCode}</span>
                    </p>
                  </div>
                </div>

                {seatData.charges?.totalFare > 0 && (
                  <div className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-left sm:text-right shrink-0">
                    <span className="text-[10px] font-mono uppercase text-slate-500 block">
                      Live Fare
                    </span>
                    <span className="font-mono text-xl font-extrabold text-amber-400 inline-flex items-center">
                      <FaRupeeSign className="w-3.5 h-3.5" />
                      {Number(seatData.charges.totalFare).toLocaleString("en-IN")}
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                {calendar.map((item, idx) => {
                  const parsed = parseSeatStatus(item.status, item.statusCode, item);
                  const Icon = parsed.icon;
                  const dateObj = new Date(item.date);
                  const isOpen = expandedIndex === idx;
                  const chance = item.confirmationChance;

                  return (
                    <div
                      key={idx}
                      className={`rounded-2xl border bg-[#0b101b]/95 transition-colors overflow-hidden ${parsed.borderStyle}`}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedIndex(isOpen ? null : idx)}
                        className="w-full p-4 flex items-center justify-between gap-3 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-center shrink-0 min-w-[76px]">
                            <span className="text-[10px] font-mono font-bold text-teal-400 uppercase block">
                              {isNaN(dateObj) ? "DAY" : dateObj.toLocaleDateString("en-IN", { weekday: "short" })}
                            </span>
                            <span className="text-xs font-mono font-bold text-white">
                              {isNaN(dateObj)
                                ? item.date
                                : dateObj.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Icon className={`w-4 h-4 shrink-0 ${parsed.accentText}`} />
                              <span className={`font-mono font-extrabold text-sm sm:text-base ${parsed.accentText}`}>
                                {parsed.displayTitle}
                              </span>
                              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400">
                                {parsed.rawCode}
                              </span>
                              {chance != null && (
                                <span
                                  className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded border ${
                                    chance >= 70
                                      ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300"
                                      : chance >= 40
                                        ? "bg-amber-500/15 border-amber-500/35 text-amber-300"
                                        : "bg-rose-500/15 border-rose-500/35 text-rose-300"
                                  }`}
                                >
                                  {chance}% Confirm Chance
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5 truncate">
                              {parsed.summarySubtitle}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className={`font-mono text-[10px] font-bold px-2.5 py-1 rounded-lg border ${parsed.badgeStyle}`}>
                            {parsed.statusLabel}
                          </span>
                          {isOpen ? (
                            <FaChevronUp className="w-3 h-3 text-slate-500" />
                          ) : (
                            <FaChevronDown className="w-3 h-3 text-slate-500" />
                          )}
                        </div>
                      </button>

                      <AnimatePresence>
                        {isOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden border-t border-slate-800/80 bg-slate-950/70"
                          >
                            <div className="p-4 space-y-2.5 text-xs">
                              <p className="text-slate-300 leading-relaxed">
                                {parsed.plainMeaning}
                              </p>
                              <div className="flex flex-wrap gap-4 text-[11px] text-slate-400">
                                <span>
                                  Boarding: <strong className="text-white">{parsed.boarding}</strong>
                                </span>
                                <span>
                                  Chart: <strong className="text-slate-300">{parsed.chartPolicy}</strong>
                                </span>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
}
