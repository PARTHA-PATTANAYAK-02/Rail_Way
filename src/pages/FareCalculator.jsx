import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaTrain,
  FaSearch,
  FaCalendarAlt,
  FaRupeeSign,
  FaReceipt,
  FaLayerGroup,
  FaUserFriends,
  FaArrowRight,
  FaBolt,
  FaRoute,
  FaInfoCircle,
  FaCheckCircle,
} from "react-icons/fa";
import fetchApi, {
  extractTrainNumber,
  parseApiError,
} from "../utils/api.js";
import { fetchRapidFare, hasRapidApi } from "../utils/rapidApi.js";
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
  { code: "SL", name: "Sleeper Class (SL)" },
  { code: "2S", name: "Second Sitting (2S)" },
];

const QUOTAS = [
  { code: "GN", name: "General Quota (GN)" },
  { code: "TQ", name: "Tatkal Quota (TQ)" },
  { code: "LD", name: "Ladies Quota (LD)" },
  { code: "SS", name: "Senior Citizen (SS)" },
];

function estimateIndianRailFare({ distanceKm, classCode, quotaCode, trainType = "", trainName = "" }) {
  const dist = Math.max(50, Number(distanceKm) || 0);
  const typeStr = `${trainType} ${trainName}`.toLowerCase();
  const isPremium =
    typeStr.includes("rajdhani") ||
    typeStr.includes("shatabdi") ||
    typeStr.includes("duronto") ||
    typeStr.includes("vande bharat");
  const isSuperfast = isPremium || typeStr.includes("superfast") || typeStr.includes("sf ");

  const ratePerKm = {
    "1A": isPremium ? 3.55 : 2.95,
    "2A": isPremium ? 2.15 : 1.75,
    "3A": isPremium ? 1.55 : 1.22,
    "3E": 1.12,
    CC: isPremium ? 1.65 : 1.28,
    EC: isPremium ? 3.1 : 2.5,
    SL: 0.45,
    "2S": 0.25,
  };
  const reservationFees = { "1A": 60, "2A": 50, "3A": 40, "3E": 40, CC: 40, EC: 60, SL: 20, "2S": 15 };
  const superfastFees = { "1A": 75, "2A": 45, "3A": 45, "3E": 45, CC: 45, EC: 75, SL: 30, "2S": 15 };

  const isAC = ["1A", "2A", "3A", "3E", "CC", "EC"].includes(classCode);
  const baseFare = Math.round((dist * (ratePerKm[classCode] || 1.2)) / 5) * 5;
  const reservationCharge = reservationFees[classCode] ?? 40;
  const superfastCharge = isSuperfast ? (superfastFees[classCode] ?? 30) : 0;

  let tatkalFare = 0;
  if (quotaCode === "TQ") {
    const minFee = { "2S": 15, SL: 100, "3A": 300, "3E": 300, CC: 125, "2A": 400, EC: 400, "1A": 400 }[classCode] || 300;
    const maxFee = { "2S": 15, SL: 200, "3A": 400, "3E": 400, CC: 225, "2A": 500, EC: 500, "1A": 500 }[classCode] || 400;
    tatkalFare = Math.min(maxFee, Math.max(minFee, Math.round(baseFare * 0.3)));
  }

  const cateringCharge = isPremium ? (dist > 700 ? 325 : 185) : 0;
  const subtotal = baseFare + reservationCharge + superfastCharge + tatkalFare;
  const goodsServiceTax = isAC ? Math.round(subtotal * 0.05) : 0;
  const totalFare = Math.ceil((subtotal + goodsServiceTax + cateringCharge) / 5) * 5;

  return {
    distance: Math.round(dist),
    classCode,
    quotaCode,
    totalFare,
    source: "estimate",
    items: [
      { title: "Base Fare", cost: baseFare },
      { title: "Reservation Fee", cost: reservationCharge },
      { title: "Superfast Charge", cost: superfastCharge },
      { title: "GST (5% on AC)", cost: goodsServiceTax },
      { title: "Catering Charge", cost: cateringCharge },
      { title: "Tatkal / Dynamic", cost: tatkalFare },
    ],
  };
}

export default function FareCalculator() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTrain = searchParams.get("train") || "";

  const [trainNumber, setTrainNumber] = useState(initialTrain);
  const [activeTrainNum, setActiveTrainNum] = useState("");
  const [stationsList, setStationsList] = useState([]);
  const [trainMeta, setTrainMeta] = useState(null);

  const [sourceStation, setSourceStation] = useState("");
  const [destinationStation, setDestinationStation] = useState("");
  const [journeyDate, setJourneyDate] = useState(() =>
    new Date().toISOString().split("T")[0]
  );
  const [classCode, setClassCode] = useState("3A");
  const [quotaCode, setQuotaCode] = useState("GN");

  const [fareData, setFareData] = useState(null);
  const [rapidAllClasses, setRapidAllClasses] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [loadingFare, setLoadingFare] = useState(false);

  const fetchHalts = useCallback(
    async (rawNumber) => {
      const num = extractTrainNumber(rawNumber);
      if (!num) {
        setError("Please select or enter a valid train number.");
        return;
      }

      setLoadingSchedule(true);
      setError("");
      setNotice("");
      setStationsList([]);
      setSourceStation("");
      setDestinationStation("");
      setFareData(null);
      setRapidAllClasses(null);
      setTrainMeta(null);

      try {
        const response = await fetchApi.get(
          `/trains/${encodeURIComponent(num)}?haltsOnly=true`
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
          distance: Number(r.distance) || 0,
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
        setError(parseApiError(err, "Unable to load train route.").message);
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

  const handleCalculateFare = async (e) => {
    if (e) e.preventDefault();
    if (!sourceStation || !destinationStation) {
      setError("Please select both boarding and destination stations.");
      return;
    }

    setLoadingFare(true);
    setError("");
    setNotice("");
    setFareData(null);
    setRapidAllClasses(null);

    const src = stationsList.find((s) => s.code === sourceStation);
    const dst = stationsList.find((s) => s.code === destinationStation);
    const segDist = Math.max(
      0,
      (dst?.distance ?? trainMeta?.distance ?? 0) - (src?.distance ?? 0)
    );

    try {
      // 1. Try Official Live Fare via RapidAPI irctc1 first (works on free key!)
      if (hasRapidApi) {
        try {
          const rf = await fetchRapidFare({
            trainNo: activeTrainNum,
            fromCode: sourceStation,
            toCode: destinationStation,
          });
          setRapidAllClasses(rf);
          const list = quotaCode === "TQ" ? rf.tatkal || [] : rf.general || [];
          const picked =
            list.find((c) => c.classType === classCode) || list[0] || null;
          if (picked) {
            setFareData({
              source: "rapidapi",
              classCode: picked.classType,
              quotaCode,
              distance: Math.round(segDist || trainMeta?.distance || 0),
              totalFare: picked.fare,
              items: (picked.breakup || [])
                .filter((b) => b.key !== "total")
                .map((b) => ({ title: b.title, cost: b.cost })),
            });
            setLoadingFare(false);
            return;
          }
        } catch {
          // fall through to RailRadar / estimate
        }
      }

      // 2. Fallback to RailRadar /fare
      const params = new URLSearchParams({
        journeyDate,
        source: sourceStation,
        destination: destinationStation,
        classCode,
        quotaCode,
      });
      const response = await fetchApi.get(
        `/trains/${encodeURIComponent(activeTrainNum)}/fare?${params}`
      );
      const d = response.data?.data || response.data;
      const br = d?.breakdown || {};
      setFareData({
        source: "railradar",
        classCode: d.classCode || classCode,
        quotaCode: d.quotaCode || quotaCode,
        distance: d.distance || Math.round(segDist),
        totalFare: d.totalFare || br.totalFare || 0,
        items: [
          { title: "Base Fare", cost: br.baseFare || 0 },
          { title: "Reservation Fee", cost: br.reservationCharge || 0 },
          { title: "Superfast Charge", cost: br.superfastCharge || 0 },
          { title: "GST / Service Tax", cost: br.goodsServiceTax || br.wpServiceTax || 0 },
          { title: "Catering Charge", cost: br.cateringCharge || 0 },
          { title: "Dynamic / Tatkal", cost: (br.dynamicFare || 0) + (br.tatkalFare || 0) },
        ],
      });
    } catch {
      // 3. Final honest fallback: distance-based tariff estimate
      const estimate = estimateIndianRailFare({
        distanceKm: segDist || trainMeta?.distance || 500,
        classCode,
        quotaCode,
        trainType: trainMeta?.type,
        trainName: trainMeta?.name,
      });
      setNotice(
        "Live fare APIs were unavailable for this selection. Showing an approximate distance-based Indian Railways tariff estimate."
      );
      setFareData(estimate);
    } finally {
      setLoadingFare(false);
    }
  };

  const sourceIdx = stationsList.findIndex((s) => s.code === sourceStation);
  const destOptions =
    sourceIdx !== -1 ? stationsList.slice(sourceIdx + 1) : stationsList.slice(1);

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
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-400 text-[10px] font-mono font-bold uppercase tracking-wider mb-2">
            <FaReceipt className="w-2.5 h-2.5" />
            Official IRCTC Fare Lookup
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Fare Calculator
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Live itemized ticket fares (General &amp; Tatkal) via RapidAPI IRCTC with automatic tariff fallback.
          </p>
        </div>

        {/* Control Deck */}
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
              className="h-11 px-6 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <FaSearch className="w-3.5 h-3.5" />
              <span>Load Route</span>
            </button>
          </form>

          {stationsList.length > 0 && (
            <form
              onSubmit={handleCalculateFare}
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
                disabled={loadingFare}
                className="w-full h-11 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <FaBolt className="w-3.5 h-3.5" />
                <span>Get Official Fare</span>
              </button>
            </form>
          )}
        </div>

        {loadingSchedule && <Loading message="Loading train route..." />}
        {loadingFare && <Loading message="Fetching official IRCTC fare..." />}

        {error && !loadingSchedule && !loadingFare && (
          <ErrorDisplay
            title="Fare Error"
            message={error}
            onRetry={
              activeTrainNum && sourceStation
                ? handleCalculateFare
                : () => fetchHalts(trainNumber)
            }
          />
        )}

        {!stationsList.length && !fareData && !loadingSchedule && !loadingFare && !error && (
          <SearchEmptyState
            icon={FaReceipt}
            title="Calculate official IRCTC ticket fares"
            subtitle="Choose a train below or search above to load its halts, then inspect live General & Tatkal fare breakups by class."
            accentClass="from-amber-400 to-orange-500"
            onSelectSuggestion={(item) => {
              setTrainNumber(item.number);
              fetchHalts(item.number);
            }}
          />
        )}

        <AnimatePresence>
          {fareData && !loadingFare && !error && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              {notice && (
                <div className="px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-start gap-2.5">
                  <FaInfoCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>{notice}</span>
                </div>
              )}

              {/* Total Hero */}
              <div className="rounded-2xl border border-amber-500/35 bg-[#0b101b]/95 p-5 sm:p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/12 border border-amber-500/30 flex items-center justify-center text-amber-400 text-xl shrink-0">
                    <FaTrain />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-xl font-extrabold text-white">
                        {trainMeta?.name || `Train #${activeTrainNum}`}
                      </h2>
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-amber-500/12 border border-amber-500/30 text-amber-300">
                        #{activeTrainNum}
                      </span>
                      {fareData.source === "rapidapi" || fareData.source === "railradar" ? (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 uppercase">
                          <FaCheckCircle className="w-2.5 h-2.5" /> Official Live Fare
                        </span>
                      ) : (
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-300 uppercase">
                          Estimated Tariff
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap text-xs text-slate-400 font-mono mt-1.5">
                      <span className="text-emerald-300">{sourceStation}</span>
                      <FaArrowRight className="w-2.5 h-2.5 text-slate-600" />
                      <span className="text-sky-300">{destinationStation}</span>
                      <span>• {fareData.classCode}</span>
                      <span>• {fareData.quotaCode}</span>
                      {fareData.distance > 0 && (
                        <span className="inline-flex items-center gap-1 text-slate-300">
                          • <FaRoute className="w-2.5 h-2.5" /> {fareData.distance} km
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="bg-slate-950/90 border border-slate-800 rounded-2xl px-5 py-3 text-left md:text-right shrink-0">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 block">
                    Total Fare
                  </span>
                  <span className="font-mono text-3xl font-extrabold text-amber-400 inline-flex items-center gap-0.5">
                    <FaRupeeSign className="text-xl" />
                    {Number(fareData.totalFare).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              {/* All Classes Quick Compare (from RapidAPI) */}
              {rapidAllClasses && (
                <div className="rounded-2xl border border-slate-800 bg-[#0b101b]/95 p-4">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block mb-2.5">
                    All Classes Quick Compare ({quotaCode === "TQ" ? "Tatkal" : "General"})
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {(quotaCode === "TQ" ? rapidAllClasses.tatkal || [] : rapidAllClasses.general || []).map((c) => {
                      const active = c.classType === fareData.classCode;
                      return (
                        <button
                          key={c.classType}
                          type="button"
                          onClick={() => {
                            setClassCode(c.classType);
                            setFareData({
                              source: "rapidapi",
                              classCode: c.classType,
                              quotaCode,
                              distance: fareData.distance,
                              totalFare: c.fare,
                              items: (c.breakup || [])
                                .filter((b) => b.key !== "total")
                                .map((b) => ({ title: b.title, cost: b.cost })),
                            });
                          }}
                          className={`px-3.5 py-2 rounded-xl border font-mono text-xs transition-colors cursor-pointer ${
                            active
                              ? "bg-amber-500/20 border-amber-400/60 text-amber-200 font-bold"
                              : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600"
                          }`}
                        >
                          <span className="mr-2 font-bold">{c.classType}</span>
                          <span>₹{Number(c.fare).toLocaleString("en-IN")}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Breakdown Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {(fareData.items || []).map((row) => (
                  <div
                    key={row.title}
                    className="p-4 rounded-2xl bg-[#0b101b]/95 border border-slate-800/90 flex items-center justify-between gap-2"
                  >
                    <span className="text-xs font-semibold text-slate-300">
                      {row.title}
                    </span>
                    <span className="font-mono text-lg font-extrabold text-white inline-flex items-center shrink-0">
                      <FaRupeeSign className="w-3 h-3 text-slate-400 mr-0.5" />
                      {Number(row.cost || 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
}
