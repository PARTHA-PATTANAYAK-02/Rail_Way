import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaProjectDiagram,
  FaSearch,
  FaExchangeAlt,
  FaCalendarAlt,
  FaTrain,
  FaClock,
  FaShieldAlt,
  FaExclamationTriangle,
  FaCheckCircle,
  FaStar,
  FaArrowRight,
} from "react-icons/fa";
import fetchApi, {
  getStationsLookup,
  parseApiError,
  formatDuration,
  formatTime12,
} from "../utils/api.js";
import AppHeader from "../components/AppHeader.jsx";
import Footer from "../components/Footer.jsx";
import Loading from "../components/Loading.jsx";
import ErrorDisplay from "../components/ErrorDisplay.jsx";
import StationSearchInput from "../components/StationSearchInput.jsx";
import SearchEmptyState from "../components/SearchEmptyState.jsx";

const PRESETS = [
  { from: "MCA", fromLabel: "Mecheda (MCA)", to: "NDLS", toLabel: "New Delhi (NDLS)" },
  { from: "KGP", fromLabel: "Kharagpur Jn (KGP)", to: "MMCT", toLabel: "Mumbai Central (MMCT)" },
  { from: "HWH", fromLabel: "Howrah Jn (HWH)", to: "SBC", toLabel: "KSR Bengaluru (SBC)" },
];

const RISK_STYLE = {
  safe: { cls: "bg-emerald-500/15 border-emerald-500/35 text-emerald-300", icon: FaCheckCircle, label: "Safe Transfer" },
  tight: { cls: "bg-amber-500/15 border-amber-500/35 text-amber-300", icon: FaExclamationTriangle, label: "Tight Connection" },
  risky: { cls: "bg-rose-500/15 border-rose-500/35 text-rose-300", icon: FaExclamationTriangle, label: "Risky Transfer" },
};

export default function JourneyPlanner() {
  const [stations, setStations] = useState([]);
  const [loadingStations, setLoadingStations] = useState(true);

  const [fromCode, setFromCode] = useState("MCA");
  const [fromDisplay, setFromDisplay] = useState("Mecheda (MCA)");
  const [toCode, setToCode] = useState("NDLS");
  const [toDisplay, setToDisplay] = useState("New Delhi (NDLS)");
  const [viaCode, setViaCode] = useState("");
  const [viaDisplay, setViaDisplay] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    getStationsLookup()
      .then((list) => {
        if (mounted) setStations(list);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoadingStations(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSwap = () => {
    setFromCode(toCode);
    setFromDisplay(toDisplay);
    setToCode(fromCode);
    setToDisplay(fromDisplay);
  };

  const runPlan = async (f = fromCode, t = toCode, v = viaCode) => {
    const src = (f || "").trim().toUpperCase();
    const dst = (t || "").trim().toUpperCase();
    const mid = (v || "").trim().toUpperCase();

    if (!src || !dst) {
      setError("Please select both origin and destination stations.");
      return;
    }
    if (src === dst) {
      setError("Origin and destination cannot be the same.");
      return;
    }

    const stops = mid && mid !== src && mid !== dst ? [src, mid, dst] : [src, dst];

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const res = await fetchApi.post("/journeys/plan", {
        stops,
        date,
      });
      setResult(res.data?.data || null);
    } catch (err) {
      setError(parseApiError(err, "Unable to plan connecting journey.").message);
    } finally {
      setLoading(false);
    }
  };

  const segments = result?.segments || [];

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 flex flex-col">
      <div className="fixed inset-0 z-0 pointer-events-none rail-grid-bg opacity-70" />
      <AppHeader />

      <main className="relative z-10 flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-8 w-full">
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-violet-500/10 border border-violet-500/25 text-violet-400 text-[10px] font-mono font-bold uppercase tracking-wider mb-2">
            <FaProjectDiagram className="w-2.5 h-2.5" />
            Multi-Train Smart Routing
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Connecting Journey Planner
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Find direct or smart 2-train connecting itineraries with transfer risk, probability &amp; backup trains.
          </p>
        </div>

        {/* Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runPlan();
          }}
          className="mb-6 p-5 rounded-2xl bg-[#0d1320]/95 border border-slate-700/80 shadow-xl space-y-4"
        >
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-3 items-center">
            <StationSearchInput
              stations={stations}
              loading={loadingStations}
              label="From"
              code={fromCode}
              displayValue={fromDisplay}
              accent="emerald"
              placeholder="Origin station..."
              onSelectStation={(code, label) => {
                setFromCode(code);
                setFromDisplay(label);
              }}
            />

            <div className="flex justify-center">
              <button
                type="button"
                onClick={handleSwap}
                className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
                title="Swap"
              >
                <FaExchangeAlt className="w-3.5 h-3.5" />
              </button>
            </div>

            <StationSearchInput
              stations={stations}
              loading={loadingStations}
              label="To"
              code={toCode}
              displayValue={toDisplay}
              accent="cyan"
              placeholder="Destination station..."
              onSelectStation={(code, label) => {
                setToCode(code);
                setToDisplay(label);
              }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_200px_auto] gap-3 items-end pt-3 border-t border-slate-800">
            <StationSearchInput
              stations={stations}
              loading={loadingStations}
              label="Via Stop (Optional)"
              code={viaCode}
              displayValue={viaDisplay}
              accent="cyan"
              placeholder="Leave empty for auto best junctions..."
              onSelectStation={(code, label) => {
                setViaCode(code);
                setViaDisplay(label);
              }}
            />

            <div>
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-1">
                <FaCalendarAlt className="text-amber-400" /> Journey Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-[54px] bg-slate-950 border border-slate-700/80 rounded-2xl px-3.5 text-sm text-white"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-[54px] px-7 rounded-2xl bg-violet-500 hover:bg-violet-400 disabled:opacity-50 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <FaSearch className="w-3.5 h-3.5" />
              <span>Plan Journey</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mr-1">
              Try:
            </span>
            {PRESETS.map((p) => (
              <button
                key={`${p.from}-${p.to}`}
                type="button"
                onClick={() => {
                  setFromCode(p.from);
                  setFromDisplay(p.fromLabel);
                  setToCode(p.to);
                  setToDisplay(p.toLabel);
                  setViaCode("");
                  setViaDisplay("");
                  runPlan(p.from, p.to, "");
                }}
                className="font-mono text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-violet-300 cursor-pointer"
              >
                {p.from} → {p.to}
              </button>
            ))}
          </div>
        </form>

        {loading && <Loading message="Computing optimal train connections..." />}
        {error && !loading && (
          <ErrorDisplay title="Planner Error" message={error} onRetry={() => runPlan()} />
        )}

        {!segments.length && !loading && !error && (
          <SearchEmptyState
            icon={FaProjectDiagram}
            title="Plan smart connecting train journeys"
            subtitle="No direct train? Pick a route below to automatically discover 2-train itineraries with transfer safety & backup options."
            accentClass="from-violet-400 to-indigo-500"
            suggestions={[
              { key: "MCA-NDLS", badge: "MCA → NDLS", from: "MCA", fromLabel: "Mecheda (MCA)", to: "NDLS", toLabel: "New Delhi (NDLS)", name: "Mecheda to New Delhi", meta: "Auto-junction via HWH / KGP" },
              { key: "KGP-MMCT", badge: "KGP → MMCT", from: "KGP", fromLabel: "Kharagpur Jn (KGP)", to: "MMCT", toLabel: "Mumbai Central (MMCT)", name: "Kharagpur to Mumbai Central", meta: "Best direct & transfer hops" },
              { key: "HWH-SBC", badge: "HWH → SBC", from: "HWH", fromLabel: "Howrah Jn (HWH)", to: "SBC", toLabel: "KSR Bengaluru (SBC)", name: "Howrah to Bengaluru", meta: "Direct & Chennai/VSKP splits" },
            ]}
            onSelectSuggestion={(item) => {
              setFromCode(item.from);
              setFromDisplay(item.fromLabel);
              setToCode(item.to);
              setToDisplay(item.toLabel);
              setViaCode("");
              setViaDisplay("");
              runPlan(item.from, item.to, "");
            }}
          />
        )}

        <AnimatePresence>
          {segments.length > 0 && !loading && !error && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {segments.map((seg, sIdx) => {
                const plan = seg.plan || {};
                const direct = plan.direct || [];
                const itineraries = plan.itineraries || [];

                return (
                  <div key={sIdx} className="space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2 px-1">
                      <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                        <span>{plan.from?.name || seg.from}</span>
                        <FaArrowRight className="w-3 h-3 text-violet-400" />
                        <span>{plan.to?.name || seg.to}</span>
                      </h2>
                      <span className="font-mono text-xs text-slate-400">
                        {direct.length} direct • {itineraries.length} connecting
                      </span>
                    </div>

                    {/* Direct trains if any */}
                    {direct.length > 0 && (
                      <div className="space-y-2.5">
                        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400 px-1">
                          Direct Trains ({direct.length})
                        </h3>
                        {direct.slice(0, 8).map((leg, i) => (
                          <div
                            key={`${leg.train?.number}-${i}`}
                            className="p-4 rounded-2xl border border-slate-800 bg-[#0b101b]/95 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono text-sm font-extrabold text-emerald-300">
                                  #{leg.train?.number}
                                </span>
                                <span className="font-bold text-white text-sm">
                                  {leg.train?.name}
                                </span>
                                {leg.train?.classes?.length > 0 && (
                                  <span className="font-mono text-[10px] text-slate-400">
                                    ({leg.train.classes.join(", ")})
                                  </span>
                                )}
                              </div>
                              <p className="text-xs font-mono text-slate-400 mt-1">
                                {formatTime12(leg.from?.departure)} ({leg.from?.code}) →{" "}
                                {formatTime12(leg.to?.arrival)} ({leg.to?.code}) •{" "}
                                {formatDuration(leg.durationMinutes)} • {leg.distanceKm} km
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {leg.expectedDelayMinutes > 0 && (
                                <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 text-rose-300">
                                  Avg +{leg.expectedDelayMinutes}m
                                </span>
                              )}
                              <Link
                                to={`/live?train=${leg.train?.number}`}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold"
                              >
                                Live
                              </Link>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Connecting Itineraries */}
                    {itineraries.length > 0 && (
                      <div className="space-y-3">
                        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-violet-400 px-1">
                          Smart Connecting Routes ({Math.min(10, itineraries.length)} of {itineraries.length})
                        </h3>

                        {itineraries.slice(0, 10).map((it, idx) => {
                          const risk = RISK_STYLE[it.overallRisk] || RISK_STYLE.safe;
                          const RiskIcon = risk.icon;
                          const legs = it.legs || [];
                          const transfers = it.transfers || [];

                          return (
                            <div
                              key={idx}
                              className={`p-4 sm:p-5 rounded-2xl border bg-[#0b101b]/95 space-y-4 ${
                                it.recommended
                                  ? "border-violet-500/50 shadow-[0_0_25px_rgba(139,92,246,0.12)]"
                                  : "border-slate-800"
                              }`}
                            >
                              {/* Top Summary */}
                              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
                                <div className="flex items-center gap-2 flex-wrap">
                                  {it.recommended && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-violet-500/20 border border-violet-500/40 text-violet-300">
                                      <FaStar className="w-2.5 h-2.5" /> Recommended
                                    </span>
                                  )}
                                  <span
                                    className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded border ${risk.cls}`}
                                  >
                                    <RiskIcon className="w-2.5 h-2.5" />
                                    {risk.label}
                                  </span>
                                </div>

                                <div className="font-mono text-xs text-slate-300 flex items-center gap-3">
                                  <span className="font-bold text-white inline-flex items-center gap-1">
                                    <FaClock className="text-violet-400 w-3 h-3" />
                                    {formatDuration(it.totalDurationMinutes)}
                                  </span>
                                  <span className="text-slate-400">
                                    {Math.round(it.totalDistanceKm || 0)} km
                                  </span>
                                </div>
                              </div>

                              {/* Legs & Transfers */}
                              <div className="space-y-3">
                                {legs.map((leg, lIdx) => {
                                  const transfer = transfers[lIdx];
                                  return (
                                    <div key={lIdx} className="space-y-2.5">
                                      <div className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                        <div>
                                          <div className="flex items-center gap-2 flex-wrap">
                                            <FaTrain className="w-3 h-3 text-emerald-400" />
                                            <Link
                                              to={`/live?train=${leg.train?.number}`}
                                              className="font-mono font-bold text-sm text-emerald-300 hover:underline"
                                            >
                                              #{leg.train?.number}
                                            </Link>
                                            <span className="font-bold text-sm text-white">
                                              {leg.train?.name}
                                            </span>
                                            {leg.expectedDelayMinutes > 0 && (
                                              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-rose-500/12 border border-rose-500/30 text-rose-300">
                                                avg +{leg.expectedDelayMinutes}m
                                              </span>
                                            )}
                                          </div>
                                          <p className="font-mono text-xs text-slate-400 mt-1">
                                            <strong className="text-slate-200">
                                              {formatTime12(leg.from?.departure)}
                                            </strong>{" "}
                                            {leg.from?.name} ({leg.from?.code}) →{" "}
                                            <strong className="text-slate-200">
                                              {formatTime12(leg.to?.arrival)}
                                            </strong>{" "}
                                            {leg.to?.name} ({leg.to?.code})
                                          </p>
                                        </div>

                                        <div className="font-mono text-xs text-slate-400 shrink-0 sm:text-right">
                                          <span className="text-slate-200 font-bold block">
                                            {formatDuration(leg.durationMinutes)}
                                          </span>
                                          <span>{leg.distanceKm} km</span>
                                        </div>
                                      </div>

                                      {/* Transfer Layover Strip */}
                                      {transfer && (
                                        <div className="ml-4 pl-4 border-l-2 border-dashed border-violet-500/40 py-1.5 space-y-1">
                                          <div className="flex flex-wrap items-center gap-2 text-xs">
                                            <span className="font-mono font-bold text-violet-300">
                                              Change at {transfer.station?.name} ({transfer.station?.code})
                                            </span>
                                            <span className="text-slate-400">
                                              • Wait {formatDuration(transfer.waitMinutes)}
                                            </span>
                                            {transfer.connectionProbability != null && (
                                              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/12 border border-emerald-500/30 text-emerald-300">
                                                <FaShieldAlt className="w-2.5 h-2.5" />
                                                {transfer.connectionProbability}% catch chance
                                              </span>
                                            )}
                                          </div>
                                          {transfer.backup && (
                                            <p className="text-[11px] font-mono text-slate-400">
                                              Backup:{" "}
                                              <Link
                                                to={`/live?train=${transfer.backup.trainNumber}`}
                                                className="text-sky-400 hover:underline"
                                              >
                                                #{transfer.backup.trainNumber} {transfer.backup.trainName}
                                              </Link>{" "}
                                              (Dep {formatTime12(transfer.backup.departure)})
                                            </p>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {direct.length === 0 && itineraries.length === 0 && (
                      <ErrorDisplay
                        title="No Routes Found"
                        message="No direct or connecting trains were found for this date and station pair."
                        variant="info"
                        showRetry={false}
                      />
                    )}
                  </div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
}
