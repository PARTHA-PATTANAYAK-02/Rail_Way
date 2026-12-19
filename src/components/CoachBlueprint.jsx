import { useMemo } from "react";
import { motion } from "framer-motion";
import { FaBed, FaChair, FaInfoCircle } from "react-icons/fa";

const BERTH_COLORS = {
  LB: { bg: "bg-emerald-50", border: "border-emerald-300", text: "text-emerald-700", label: "Lower" },
  MB: { bg: "bg-amber-50", border: "border-amber-300", text: "text-amber-700", label: "Middle" },
  UB: { bg: "bg-sky-50", border: "border-sky-300", text: "text-sky-700", label: "Upper" },
  SL: { bg: "bg-violet-50", border: "border-violet-300", text: "text-violet-700", label: "Side Lower" },
  SU: { bg: "bg-pink-50", border: "border-pink-300", text: "text-pink-700", label: "Side Upper" },
  WS: { bg: "bg-teal-50", border: "border-teal-300", text: "text-teal-700", label: "Window" },
  MS: { bg: "bg-slate-100", border: "border-slate-300", text: "text-slate-700", label: "Middle Seat" },
  AS: { bg: "bg-cyan-50", border: "border-cyan-300", text: "text-cyan-700", label: "Aisle" },
};

const getBerthStyle = (type = "") => {
  const key = String(type).toUpperCase();
  return (
    BERTH_COLORS[key] || {
      bg: "bg-slate-100",
      border: "border-slate-300",
      text: "text-slate-700",
      label: key || "Seat",
    }
  );
};

export default function CoachBlueprint({ coach, blueprint }) {
  const berthStats = useMemo(() => {
    if (!blueprint?.cabins) return [];
    const counts = {};
    for (const cabin of blueprint.cabins) {
      const all = [
        ...(cabin.main || []),
        ...(cabin.side || []),
        ...(cabin.seats || []),
      ];
      for (const b of all) {
        const key = String(b.type || "SEAT").toUpperCase();
        counts[key] = (counts[key] || 0) + 1;
      }
    }
    return Object.entries(counts);
  }, [blueprint]);

  if (!blueprint?.cabins?.length) return null;

  const isSleeperLayout = blueprint.cabins.some(
    (c) => (c.main?.length || 0) > 0 || (c.side?.length || 0) > 0
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="card-3d rounded-3xl p-5 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-500 icon-3d flex items-center justify-center shrink-0">
            {isSleeperLayout ? (
              <FaBed className="w-4 h-4 rp-keep-white text-white" />
            ) : (
              <FaChair className="w-4 h-4 rp-keep-white text-white" />
            )}
          </div>
          <div>
            <h4 className="text-base font-extrabold text-slate-900 flex items-center gap-2 flex-wrap">
              <span>Coach {coach?.code} — Berth Blueprint</span>
              <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700">
                {blueprint.totalBerths || coach?.totalBerths} Berths
              </span>
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              {blueprint.className || coach?.className} • Hover any berth to see position
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {berthStats.map(([type, count]) => {
            const st = getBerthStyle(type);
            return (
              <span
                key={type}
                className={`inline-flex items-center gap-1.5 text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border ${st.bg} ${st.border} ${st.text}`}
                title={`${st.label}: ${count}`}
              >
                <span>{type}</span>
                <span className="opacity-70">×{count}</span>
              </span>
            );
          })}
        </div>
      </div>

      <div className="overflow-x-auto custom-scrollbar pb-2">
        <div className="inline-flex items-stretch gap-2.5 min-w-full p-3.5 rounded-2xl bg-slate-100/90 border border-slate-200">
          <div className="w-11 shrink-0 rounded-xl border border-dashed border-slate-300 bg-white flex flex-col items-center justify-between py-3 px-1 text-[9px] font-mono font-bold text-slate-400 uppercase">
            <span>WC</span>
            <span className="[writing-mode:vertical-rl] rotate-180 tracking-widest text-[8px]">
              ENTRY
            </span>
            <span>WC</span>
          </div>

          {blueprint.cabins.map((cabin) => {
            const main = cabin.main || [];
            const side = cabin.side || [];
            const seats = cabin.seats || [];
            const half = Math.ceil(main.length / 2);
            const leftMain = main.slice(0, half);
            const rightMain = main.slice(half);

            return (
              <div
                key={cabin.cabinNumber}
                className="shrink-0 flex flex-col justify-between gap-2.5 rounded-2xl border border-slate-200 bg-white shadow-sm p-2.5 min-w-[120px]"
              >
                {main.length > 0 ? (
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col gap-1">
                      {leftMain.map((b) => {
                        const st = getBerthStyle(b.type);
                        return (
                          <div
                            key={b.number}
                            title={`Berth #${b.number} — ${b.name || st.label}`}
                            className={`w-11 h-7 rounded-lg border shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] ${st.bg} ${st.border} ${st.text} flex items-center justify-between px-1.5 font-mono text-[10px] font-bold hover:scale-105 transition-transform cursor-default`}
                          >
                            <span>{b.number}</span>
                            <span className="text-[8px] opacity-80">{b.type}</span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-col gap-1">
                      {rightMain.map((b) => {
                        const st = getBerthStyle(b.type);
                        return (
                          <div
                            key={b.number}
                            title={`Berth #${b.number} — ${b.name || st.label}`}
                            className={`w-11 h-7 rounded-lg border shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] ${st.bg} ${st.border} ${st.text} flex items-center justify-between px-1.5 font-mono text-[10px] font-bold hover:scale-105 transition-transform cursor-default`}
                          >
                            <span>{b.number}</span>
                            <span className="text-[8px] opacity-80">{b.type}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-1">
                    {seats.map((b) => {
                      const st = getBerthStyle(b.type);
                      return (
                        <div
                          key={b.number}
                          title={`Seat #${b.number} — ${b.name || st.label}`}
                          className={`w-10 h-7 rounded-lg border ${st.bg} ${st.border} ${st.text} flex items-center justify-center font-mono text-[10px] font-bold hover:scale-105 transition-transform cursor-default`}
                        >
                          {b.number}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  <div className="flex-1 h-px border-t border-dashed border-slate-300" />
                  <span className="text-[8px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                    Bay {cabin.cabinNumber}
                  </span>
                  <div className="flex-1 h-px border-t border-dashed border-slate-300" />
                </div>

                {side.length > 0 ? (
                  <div className="flex flex-col gap-1">
                    {side.map((b) => {
                      const st = getBerthStyle(b.type);
                      return (
                        <div
                          key={b.number}
                          title={`Berth #${b.number} — ${b.name || st.label}`}
                          className={`w-full h-7 rounded-lg border shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] ${st.bg} ${st.border} ${st.text} flex items-center justify-between px-2 font-mono text-[10px] font-bold hover:scale-[1.03] transition-transform cursor-default`}
                        >
                          <span>{b.number}</span>
                          <span className="text-[8px] opacity-80">{b.name || st.label}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="h-4 flex items-center justify-center text-[8px] font-mono text-slate-400 uppercase">
                    Aisle
                  </div>
                )}
              </div>
            );
          })}

          <div className="w-11 shrink-0 rounded-xl border border-dashed border-slate-300 bg-white flex flex-col items-center justify-between py-3 px-1 text-[9px] font-mono font-bold text-slate-400 uppercase">
            <span>WC</span>
            <span className="[writing-mode:vertical-rl] rotate-180 tracking-widest text-[8px]">
              EXIT
            </span>
            <span>WC</span>
          </div>
        </div>
      </div>

      <p className="mt-3 text-[11px] text-slate-500 flex items-center gap-1.5">
        <FaInfoCircle className="w-3 h-3 text-indigo-400 shrink-0" />
        <span>
          Standard LHB coach layout from RailRadar blueprints. Individual train configurations may vary slightly.
        </span>
      </p>
    </motion.div>
  );
}
