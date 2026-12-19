import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaTicketAlt,
  FaSearch,
  FaTrain,
  FaArrowRight,
  FaCheckCircle,
  FaExclamationTriangle,
  FaTimesCircle,
  FaCouch,
  FaMapMarkerAlt,
  FaCalendarAlt,
  FaRupeeSign,
} from "react-icons/fa";
import { fetchRapidPnrStatus } from "../utils/rapidApi.js";
import { useServerConfig } from "../utils/serverConfig.js";
import AppHeader from "../components/AppHeader.jsx";
import Footer from "../components/Footer.jsx";
import Loading from "../components/Loading.jsx";
import ErrorDisplay from "../components/ErrorDisplay.jsx";
import SearchEmptyState from "../components/SearchEmptyState.jsx";

const getPaxBadge = (status = "") => {
  const s = String(status).toUpperCase();
  if (s.includes("CNF") || s.includes("CONFIRM")) {
    return { cls: "bg-emerald-500/15 border-emerald-500/35 text-emerald-300", Icon: FaCheckCircle };
  }
  if (s.includes("RAC")) {
    return { cls: "bg-amber-500/15 border-amber-500/35 text-amber-300", Icon: FaExclamationTriangle };
  }
  return { cls: "bg-rose-500/15 border-rose-500/35 text-rose-300", Icon: FaTimesCircle };
};

export default function PnrStatus() {
  const { rapidapi: hasRapidApi } = useServerConfig();
  const [pnrInput, setPnrInput] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleCheck = async (e) => {
    if (e) e.preventDefault();
    const digits = pnrInput.replace(/\D/g, "");
    if (digits.length !== 10) {
      setError("Please enter a valid 10-digit PNR number.");
      return;
    }

    setLoading(true);
    setError("");
    setData(null);

    try {
      const res = await fetchRapidPnrStatus(digits);
      setData(res);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to fetch PNR status right now."
      );
    } finally {
      setLoading(false);
    }
  };

  const trainNo = data?.TrainNo || data?.trainNo || data?.trainNumber || "";
  const trainName = data?.TrainName || data?.trainName || "";
  const passengers = data?.PassengerStatus || data?.passengers || [];

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 flex flex-col">
      <div className="fixed inset-0 z-0 pointer-events-none rail-grid-bg opacity-70" />
      <AppHeader />

      <main className="relative z-10 flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-8 w-full">
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[10px] font-mono font-bold uppercase tracking-wider mb-2">
            <FaTicketAlt className="w-2.5 h-2.5" />
            Live IRCTC PNR Lookup
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            PNR Status Checker
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Check live booking confirmation, coach, berth number &amp; chart status for any 10-digit PNR.
          </p>
        </div>

        {!hasRapidApi && (
          <ErrorDisplay
            title="RapidAPI Key Missing"
            message="Set RAPIDAPI_KEY and RAPIDAPI_HOST in the server environment (.env locally or Render dashboard) to enable live PNR lookup."
            variant="locked"
            showRetry={false}
          />
        )}

        {/* Search Input */}
        <form
          onSubmit={handleCheck}
          className="mb-6 p-2 rounded-2xl bg-[#0d1320]/95 border border-slate-700/80 shadow-xl"
        >
          <div className="flex flex-col sm:flex-row items-stretch gap-2">
            <div className="flex-1 flex items-center bg-slate-950/80 border border-slate-800 rounded-xl px-4">
              <FaTicketAlt className="text-emerald-400 w-4 h-4 mr-3 shrink-0" />
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                value={pnrInput}
                onChange={(e) => setPnrInput(e.target.value.replace(/\D/g, ""))}
                placeholder="Enter 10-digit PNR number..."
                className="w-full py-3 bg-transparent text-white placeholder-slate-500 font-mono text-base tracking-[0.2em] focus:outline-none"
              />
              <span className="font-mono text-[11px] text-slate-500 shrink-0">
                {pnrInput.length}/10
              </span>
            </div>

            <button
              type="submit"
              disabled={loading || !hasRapidApi}
              className="h-12 px-7 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <FaSearch className="w-3.5 h-3.5" />
              <span>Check PNR</span>
            </button>
          </div>
        </form>

        {loading && <Loading message="Checking live IRCTC PNR status..." />}
        {error && !loading && (
          <ErrorDisplay
            title="PNR Lookup Result"
            message={error}
            variant="warning"
            onRetry={handleCheck}
          />
        )}

        {!data && !loading && !error && hasRapidApi && (
          <SearchEmptyState
            icon={FaTicketAlt}
            title="Enter your 10-digit PNR number above"
            subtitle="Instantly verify live booking status, coach & berth allotment, fare details and chart preparation."
            accentClass="from-emerald-400 to-teal-500"
            suggestions={[]}
            tips={[
              {
                label: "Where to find",
                title: "10-digit PNR Number",
                desc: "Printed on the top-left of your IRCTC e-ticket, SMS confirmation, or PRS counter slip.",
              },
              {
                label: "Status Codes",
                title: "CNF • RAC • WL",
                desc: "CNF guarantees a berth; RAC gives shared Side Lower seating; WL waits for cancellations.",
              },
              {
                label: "Chart Timing",
                title: "4 Hours Before Departure",
                desc: "Final coach & berth numbers are allotted when the first reservation chart is prepared.",
              },
            ]}
          />
        )}

        <AnimatePresence>
          {data && !loading && !error && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              {/* Train & Journey Summary */}
              <div className="rounded-2xl border border-emerald-500/35 bg-[#0b101b]/95 p-5 sm:p-6 shadow-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                        PNR {data.Pnr || pnrInput}
                      </span>
                      <span
                        className={`font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                          data.ChartPrepared
                            ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300"
                            : "bg-amber-500/15 border-amber-500/35 text-amber-300"
                        }`}
                      >
                        {data.ChartPrepared ? "Chart Prepared" : "Chart Not Prepared"}
                      </span>
                    </div>
                    <h2 className="text-xl font-extrabold text-white mt-2">
                      {trainName} {trainNo && <span className="font-mono text-emerald-400">#{trainNo}</span>}
                    </h2>
                  </div>

                  {data.TicketFare && (
                    <div className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-left sm:text-right shrink-0">
                      <span className="text-[10px] font-mono uppercase text-slate-500 block">
                        Ticket Fare
                      </span>
                      <span className="font-mono text-lg font-extrabold text-amber-400 inline-flex items-center">
                        <FaRupeeSign className="w-3.5 h-3.5" />
                        {Number(data.TicketFare).toLocaleString("en-IN")}
                      </span>
                    </div>
                  )}
                </div>

                {/* Route + Date */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                    <span className="text-[10px] font-mono uppercase text-slate-500 block">
                      Journey Route
                    </span>
                    <p className="font-bold text-white mt-1 flex items-center gap-1.5">
                      <span className="text-emerald-300">{data.From || data.BoardingPoint}</span>
                      <FaArrowRight className="w-2.5 h-2.5 text-slate-600" />
                      <span className="text-sky-300">{data.To || data.ReservationUpto}</span>
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                    <span className="text-[10px] font-mono uppercase text-slate-500 block">
                      Date of Journey
                    </span>
                    <p className="font-mono font-bold text-white mt-1 flex items-center gap-1.5">
                      <FaCalendarAlt className="w-3 h-3 text-amber-400" />
                      {data.Doj || "—"}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                    <span className="text-[10px] font-mono uppercase text-slate-500 block">
                      Class / Quota
                    </span>
                    <p className="font-mono font-bold text-white mt-1">
                      {data.Class || "—"} {data.Quota ? `• ${data.Quota}` : ""}
                    </p>
                  </div>
                </div>

                {/* Quick Cross-Links */}
                {trainNo && (
                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-800/80">
                    <Link
                      to={`/live?train=${trainNo}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300"
                    >
                      <FaTrain className="w-3 h-3" /> Track Live
                    </Link>
                    <Link
                      to={`/coaches?train=${trainNo}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-300"
                    >
                      <FaCouch className="w-3 h-3" /> Coach Blueprint
                    </Link>
                    <Link
                      to={`/platform?train=${trainNo}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300"
                    >
                      <FaMapMarkerAlt className="w-3 h-3" /> Platform Position
                    </Link>
                  </div>
                )}
              </div>

              {/* Passengers Table */}
              {passengers.length > 0 && (
                <div className="rounded-2xl border border-slate-800 bg-[#0b101b]/95 overflow-hidden shadow-xl">
                  <div className="px-5 py-3.5 border-b border-slate-800 text-sm font-bold text-white">
                    Passenger Status ({passengers.length})
                  </div>
                  <div className="divide-y divide-slate-800/70">
                    {passengers.map((p, idx) => {
                      const curr = p.CurrentStatus || p.currentStatus || "—";
                      const book = p.BookingStatus || p.bookingStatus || "—";
                      const badge = getPaxBadge(curr);
                      const Icon = badge.Icon;
                      return (
                        <div
                          key={idx}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div>
                            <span className="font-mono text-xs text-slate-500 block">
                              Passenger #{p.Number || idx + 1}
                            </span>
                            <span className="text-xs text-slate-400">
                              Booking: <strong className="font-mono text-slate-200">{book}</strong>
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            {p.Coach && (
                              <span className="font-mono text-xs font-bold px-2 py-1 rounded bg-slate-800 border border-slate-700 text-sky-300">
                                Coach {p.Coach} {p.Berth ? `• Berth ${p.Berth}` : ""}
                              </span>
                            )}
                            <span
                              className={`inline-flex items-center gap-1.5 font-mono text-xs font-bold px-3 py-1 rounded-lg border ${badge.cls}`}
                            >
                              <Icon className="w-3 h-3" />
                              {curr}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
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
