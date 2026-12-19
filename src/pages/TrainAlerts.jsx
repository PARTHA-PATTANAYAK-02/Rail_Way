import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FaExclamationTriangle,
  FaSearch,
  FaSync,
  FaBan,
  FaRandom,
  FaClock,
  FaCut,
  FaArrowRight,
  FaTrain,
  FaMagic,
} from "react-icons/fa";
import {
  cachedGet,
  CACHE_TTL,
  parseApiError,
  formatTime12,
} from "../utils/api.js";
import { useLanguage } from "../context/LanguageContext.jsx";
import { summarizeAlertsDigest } from "../utils/gemini.js";
import { useServerConfig } from "../utils/serverConfig.js";
import AppHeader from "../components/AppHeader.jsx";
import Footer from "../components/Footer.jsx";
import Loading from "../components/Loading.jsx";
import ErrorDisplay from "../components/ErrorDisplay.jsx";

const TYPE_META = {
  CANCELLED: {
    label: "Cancelled",
    cls: "bg-rose-500/15 border-rose-500/35 text-rose-300",
    icon: FaBan,
  },
  PARTIALLY_CANCELLED: {
    label: "Partially Cancelled",
    cls: "bg-amber-500/15 border-amber-500/35 text-amber-300",
    icon: FaCut,
  },
  DIVERTED: {
    label: "Diverted",
    cls: "bg-purple-500/15 border-purple-500/35 text-purple-300",
    icon: FaRandom,
  },
  RESCHEDULED: {
    label: "Rescheduled",
    cls: "bg-sky-500/15 border-sky-500/35 text-sky-300",
    icon: FaClock,
  },
};

export default function TrainAlerts() {
  const { lang } = useLanguage();
  const { gemini: geminiReady } = useServerConfig();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(40);
  const [digest, setDigest] = useState("");
  const [digestLoading, setDigestLoading] = useState(false);
  const [digestError, setDigestError] = useState("");

  const fetchAlerts = useCallback(async (force = false) => {
    setLoading(true);
    setError("");
    if (force) {
      setDigest("");
      setDigestError("");
    }
    try {
      const res = await cachedGet("/trains/exceptions", {
        ttlMs: CACHE_TTL.ALERTS,
        force,
      });
      setData(res.data?.data || null);
    } catch (err) {
      setError(parseApiError(err, "Unable to load live railway exceptions.").message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => fetchAlerts(false), 0);
    return () => clearTimeout(t);
  }, [fetchAlerts]);

  const summary = data?.summary || {};
  const filtered = useMemo(() => {
    const list = data?.trains || [];
    const q = query.toLowerCase().trim();
    return list.filter((item) => {
      if (typeFilter !== "ALL" && item.primaryType !== typeFilter) return false;
      if (!q) return true;
      return (
        item.trainNumber?.includes(q) ||
        item.trainName?.toLowerCase().includes(q) ||
        item.sourceStationCode?.toLowerCase().includes(q) ||
        item.destinationStationCode?.toLowerCase().includes(q) ||
        item.sourceStationName?.toLowerCase().includes(q) ||
        item.destinationStationName?.toLowerCase().includes(q) ||
        item.message?.toLowerCase().includes(q)
      );
    });
  }, [data, typeFilter, query]);

  const handleDigest = async () => {
    if (!data || digestLoading) return;
    setDigestLoading(true);
    setDigestError("");
    try {
      const text = await summarizeAlertsDigest({
        summary: data.summary || {},
        trains: data.trains || [],
        lang,
      });
      setDigest(text);
    } catch (err) {
      setDigestError(err?.message || "Unable to summarize alerts.");
    } finally {
      setDigestLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 flex flex-col">
      <div className="fixed inset-0 z-0 pointer-events-none rail-grid-bg opacity-70" />
      <AppHeader />

      <main className="relative z-10 flex-1 max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/25 text-rose-400 text-[10px] font-mono font-bold uppercase tracking-wider mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />
              Live Service Exceptions
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Cancellations &amp; Diversions
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Today&apos;s cancelled, partially cancelled, diverted &amp; rescheduled Indian Railways trains.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {data && (
              <button
                type="button"
                onClick={handleDigest}
                disabled={digestLoading || !geminiReady}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-45 text-xs font-bold text-white rp-keep-white cursor-pointer transition-all"
              >
                <FaMagic className={`w-3 h-3 rp-keep-white ${digestLoading ? "animate-pulse" : ""}`} />
                <span>{digestLoading ? "Summarizing..." : "AI Alerts Digest"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => fetchAlerts(true)}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white cursor-pointer"
            >
              <FaSync className={`w-3 h-3 ${loading ? "animate-spin text-rose-400" : ""}`} />
              <span>Refresh Feed</span>
            </button>
          </div>
        </div>

        {(digest || digestError) && (
          <div className="mb-6 p-4 rounded-2xl border border-indigo-400/35 bg-indigo-500/10">
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-300 mb-2">
              <FaMagic className="w-3 h-3" />
              Gemini Commuter Digest
            </div>
            {digestError ? (
              <p className="text-xs text-rose-400">{digestError}</p>
            ) : (
              <div className="text-xs text-slate-200 leading-relaxed space-y-1.5">
                {digest
                  .split("\n")
                  .map((l) => l.trim())
                  .filter(Boolean)
                  .map((line, i) => (
                    <p key={i}>{line.replace(/\*\*/g, "")}</p>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* Summary KPI Cards */}
        {data && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
            {[
              { id: "ALL", label: "Total Affected", val: summary.total ?? 0, color: "text-white", border: "border-slate-700" },
              { id: "CANCELLED", label: "Cancelled", val: summary.cancelled ?? 0, color: "text-rose-400", border: "border-rose-500/30" },
              { id: "PARTIALLY_CANCELLED", label: "Partially Cancelled", val: summary.partiallyCancelled ?? 0, color: "text-amber-400", border: "border-amber-500/30" },
              { id: "DIVERTED", label: "Diverted", val: summary.diverted ?? 0, color: "text-purple-400", border: "border-purple-500/30" },
              { id: "RESCHEDULED", label: "Rescheduled", val: summary.rescheduled ?? 0, color: "text-sky-400", border: "border-sky-500/30" },
            ].map((kpi) => (
              <button
                key={kpi.id}
                type="button"
                onClick={() => {
                  setTypeFilter(kpi.id);
                  setLimit(40);
                }}
                className={`text-left p-4 rounded-2xl border bg-[#0b101b]/95 transition-all cursor-pointer ${
                  typeFilter === kpi.id
                    ? `${kpi.border} ring-1 ring-white/25 bg-slate-900`
                    : "border-slate-800 hover:border-slate-700"
                }`}
              >
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
                  {kpi.label}
                </span>
                <span className={`font-mono text-2xl sm:text-3xl font-extrabold mt-1 block ${kpi.color}`}>
                  {kpi.val}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Search */}
        {data && (
          <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex items-center bg-[#0d1320] border border-slate-700/80 rounded-xl px-3.5 py-2.5 sm:w-96">
              <FaSearch className="w-3.5 h-3.5 text-slate-500 mr-2.5 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(40);
                }}
                placeholder="Search train number, name, or station..."
                className="bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none w-full"
              />
            </div>

            <span className="text-xs font-mono text-slate-400">
              Showing {Math.min(limit, filtered.length)} of {filtered.length} alerts
              {summary.updatedAt && ` • Synced ${formatTime12(summary.updatedAt)}`}
            </span>
          </div>
        )}

        {loading && <Loading message="Fetching today's live exceptions..." />}
        {error && !loading && (
          <ErrorDisplay title="Alerts Unavailable" message={error} onRetry={fetchAlerts} />
        )}

        {!loading && !error && data && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {filtered.slice(0, limit).map((item, idx) => {
                const meta = TYPE_META[item.primaryType] || {
                  label: item.primaryType || "Exception",
                  cls: "bg-slate-800 border-slate-700 text-slate-300",
                  icon: FaExclamationTriangle,
                };
                const Icon = meta.icon;
                const cleanMsg = String(item.message || "")
                  .replace(/^\[|\]$/g, "")
                  .trim();

                return (
                  <motion.div
                    key={`${item.trainNumber}-${item.startDate}-${idx}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(idx * 0.015, 0.25) }}
                    className="rounded-2xl border border-slate-800/90 bg-[#0b101b]/95 hover:border-slate-700 p-4 sm:p-5 flex flex-col justify-between gap-3 transition-colors"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-sm font-extrabold text-white">
                              #{item.trainNumber}
                            </span>
                            <h3 className="font-bold text-sm text-slate-100 truncate max-w-[260px]">
                              {item.trainName}
                            </h3>
                          </div>
                          <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-slate-300">
                              {item.sourceStationCode}
                            </span>
                            <FaArrowRight className="w-2.5 h-2.5 text-slate-600" />
                            <span className="font-mono text-slate-300">
                              {item.destinationStationCode}
                            </span>
                            {item.trainType && (
                              <>
                                <span className="text-slate-700">•</span>
                                <span>{item.trainType}</span>
                              </>
                            )}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 inline-flex items-center gap-1.5 font-mono text-[10px] font-bold px-2.5 py-1 rounded-lg border ${meta.cls}`}
                        >
                          <Icon className="w-2.5 h-2.5" />
                          {meta.label}
                        </span>
                      </div>

                      {cleanMsg && (
                        <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/70 border border-slate-800/80 rounded-xl p-3 mt-2">
                          {cleanMsg}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/70 text-[11px]">
                      <span className="font-mono text-slate-500">
                        Run Date: {item.startDate}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Link
                          to={`/live?train=${item.trainNumber}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-300 font-semibold"
                        >
                          <FaTrain className="w-2.5 h-2.5" /> Live
                        </Link>
                        <Link
                          to={`/schedule?train=${item.trainNumber}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold"
                        >
                          Schedule
                        </Link>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {filtered.length === 0 && (
              <ErrorDisplay
                title="No Matching Alerts"
                message="Try clearing your search or switching to another exception category."
                variant="info"
                showRetry={false}
              />
            )}

            {filtered.length > limit && (
              <div className="mt-6 text-center">
                <button
                  type="button"
                  onClick={() => setLimit((prev) => prev + 40)}
                  className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm font-semibold text-white cursor-pointer"
                >
                  Show 40 More ({filtered.length - limit} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
