import { useRef, useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  FaChevronLeft,
  FaChevronRight,
  FaExchangeAlt,
  FaMapMarkerAlt,
  FaSearch,
  FaCheckCircle,
  FaTimesCircle,
  FaSnowflake,
  FaSuitcaseRolling,
  FaDoorOpen,
  FaShieldAlt,
} from "react-icons/fa";
import { getCoachTheme } from "../utils/coachUtils.js";
import CoachBlueprint from "./CoachBlueprint.jsx";

/**
 * High-craft horizontal Indian Railways Rake & Platform Viewer.
 * Features:
 * - Realistic WAP-7 Locomotive (pantograph, sloped cab, headlight beam, bogie wheels)
 * - LHB Passenger Coaches with tinted windows, roof vents, livery stripes & gangway connectors
 * - Quick coach jump chips (find "B4" instantly!)
 * - Optional platform halt banner & loco reversal indicator
 * - Interactive coach spec card + REAL berth blueprint below
 */
export default function TrainRakeViewer({
  coaches = [],
  blueprints = {},
  selectedCoach,
  onSelectCoach,
  platformNumber,
  stationName,
  reversal = false,
  accent = "amber",
}) {
  const scrollRef = useRef(null);
  const coachRefs = useRef({});
  const [coachFilter, setCoachFilter] = useState("");
  const [reversedView, setReversedView] = useState(false);

  const displayedCoaches = reversedView ? [...coaches].reverse() : coaches;

  const scrollByAmount = (dir) => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({
      left: dir === "left" ? -380 : 380,
      behavior: "smooth",
    });
  };

  // Auto-scroll selected coach into center view when picked from quick chips
  useEffect(() => {
    if (!selectedCoach) return;
    const key = `${selectedCoach.position}-${selectedCoach.code}`;
    const el = coachRefs.current[key];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [selectedCoach]);

  const handleQuickJump = (coach) => {
    onSelectCoach?.(coach);
  };

  const selectedTheme = selectedCoach ? getCoachTheme(selectedCoach) : null;
  const SelectedIcon = selectedTheme?.icon;

  // Match blueprint by classType (e.g. "3A", "2A", "1A", "SL", "CC")
  const activeBlueprint = (() => {
    if (!selectedCoach || !blueprints) return null;
    const candidates = [
      selectedCoach.classType,
      selectedCoach.category?.toUpperCase(),
      selectedTheme?.shortLabel,
    ].filter(Boolean);
    for (const k of candidates) {
      if (blueprints[k]) return blueprints[k];
      if (blueprints[k.toUpperCase()]) return blueprints[k.toUpperCase()];
    }
    return null;
  })();

  const matchingChips = coachFilter.trim()
    ? coaches.filter((c) =>
        `${c.code} ${c.classType || ""} ${c.className || ""}`
          .toLowerCase()
          .includes(coachFilter.toLowerCase().trim())
      )
    : coaches;

  const accentBorder =
    accent === "rose" ? "border-rose-500/35" : "border-amber-500/35";
  const accentText =
    accent === "rose" ? "text-rose-400" : "text-amber-400";

  return (
    <div className="space-y-5">
      {/* Main Train Track Card */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#0b101b]/95 p-5 sm:p-6 shadow-2xl overflow-hidden">
        {/* Top Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-lg font-extrabold text-white tracking-tight">
                {platformNumber ? "Platform Halt Position" : "Visual Train Rake"}
              </h3>
              <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-slate-300">
                {coaches.length} Units
              </span>
              {reversal && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-rose-500/15 border border-rose-500/35 text-rose-300">
                  <FaExchangeAlt className="w-2.5 h-2.5" />
                  Loco Reversal
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Click any coach on the track or use quick-jump chips to inspect berth layout
            </p>
          </div>

          {/* Search + Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex items-center bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-1.5">
              <FaSearch className="w-3 h-3 text-slate-500 mr-2 shrink-0" />
              <input
                type="text"
                value={coachFilter}
                onChange={(e) => setCoachFilter(e.target.value)}
                placeholder="Find coach (e.g. B4, A1)"
                className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none w-36 font-mono"
              />
            </div>

            <button
              type="button"
              onClick={() => setReversedView((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
              title="Flip train direction view"
            >
              <FaExchangeAlt className="w-3 h-3 text-amber-400" />
              <span>Flip View</span>
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => scrollByAmount("left")}
                className="w-8 h-8 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer"
                aria-label="Scroll left"
              >
                <FaChevronLeft className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => scrollByAmount("right")}
                className="w-8 h-8 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer"
                aria-label="Scroll right"
              >
                <FaChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

        {/* Quick-Jump Coach Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-3 mb-3 border-b border-slate-800/70">
          {matchingChips.map((c, idx) => {
            const theme = getCoachTheme(c);
            const active =
              selectedCoach?.position === c.position &&
              selectedCoach?.code === c.code;
            return (
              <button
                key={`${c.position}-${c.code}-${idx}`}
                type="button"
                onClick={() => handleQuickJump(c)}
                className={`shrink-0 font-mono text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                  active
                    ? `${theme.badge} ring-1 ring-white/40 scale-105`
                    : `${theme.chip} opacity-80 hover:opacity-100`
                }`}
              >
                {c.code}
              </button>
            );
          })}
          {matchingChips.length === 0 && (
            <span className="text-xs text-slate-500 font-mono py-1">
              No coach matching &ldquo;{coachFilter}&rdquo;
            </span>
          )}
        </div>

        {/* Platform Strip (when viewing a station) */}
        {(platformNumber || stationName) && (
          <div className="mb-3 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-amber-500/15 border border-amber-500/35 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-amber-300">
              <FaMapMarkerAlt className="w-3.5 h-3.5 text-amber-400" />
              <span>
                {platformNumber ? `PLATFORM ${platformNumber}` : "ASSIGNED PLATFORM"}
              </span>
              {stationName && (
                <span className="text-slate-300 font-sans font-semibold">
                  • {stationName}
                </span>
              )}
            </div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300/80 hidden sm:inline">
              Yellow Safety Line
            </span>
          </div>
        )}

        {/* Direction Indicators */}
        <div className="flex items-center justify-between text-[10px] font-mono font-bold uppercase tracking-wider px-1 mb-2">
          <span className="text-amber-400">
            {reversedView ? "◀ REAR / GUARD END" : "◀ ENGINE / FRONT"}
          </span>
          <span className="text-slate-500 hidden sm:inline">
            Overhead Catenary 25kV AC
          </span>
          <span className="text-emerald-400">
            {reversedView ? "ENGINE / FRONT ▶" : "REAR / GUARD END ▶"}
          </span>
        </div>

        {/* Visual Track Stage — kept sleek dark slate with rp-keep-dark so loco headlight & windows pop in 3D! */}
        <div className="rp-keep-dark relative rounded-2xl bg-gradient-to-b from-[#1e293b] via-[#0f172a] to-[#0b1120] border border-slate-300 shadow-inner overflow-hidden pt-5 pb-4 px-3">
          {/* Overhead power line */}
          <div className="absolute top-3 left-0 right-0 h-px bg-slate-500/50 pointer-events-none" />
          <div className="absolute top-6 left-0 right-0 h-px bg-slate-600/60 pointer-events-none" />

          {/* Track Rails + Sleepers at bottom */}
          <div className="absolute left-0 right-0 bottom-5 h-3.5 pointer-events-none">
            <div className="h-0.5 w-full bg-slate-400/70" />
            <div className="h-2.5 w-full rail-track-sleepers" />
            <div className="h-0.5 w-full bg-slate-400/80" />
          </div>

          {/* Horizontal Scrolling Train */}
          <div
            ref={scrollRef}
            className="rp-keep-dark relative z-10 flex items-end overflow-x-auto custom-scrollbar pb-5 pt-9 px-2 select-none"
          >
            {displayedCoaches.map((coach, idx) => {
              const theme = getCoachTheme(coach);
              const isLoco = theme.type === "loco";
              const isSelected =
                selectedCoach?.position === coach.position &&
                selectedCoach?.code === coach.code;
              const isMatch =
                !coachFilter.trim() ||
                `${coach.code} ${coach.classType || ""}`
                  .toLowerCase()
                  .includes(coachFilter.toLowerCase().trim());
              const key = `${coach.position}-${coach.code}`;
              const facingRight = reversedView;

              return (
                <div
                  key={`${key}-${idx}`}
                  ref={(el) => {
                    coachRefs.current[key] = el;
                  }}
                  className={`flex items-end shrink-0 transition-opacity duration-200 ${
                    isMatch ? "opacity-100" : "opacity-30"
                  }`}
                >
                  {/* Gangway Vestibule Connector between cars */}
                  {idx > 0 && (
                    <div className="flex flex-col items-center justify-center w-2.5 mb-6 shrink-0">
                      <div className="w-2.5 h-10 bg-slate-950 border-y border-slate-700/80 flex flex-col justify-between py-1">
                        <div className="h-px bg-slate-700/60" />
                        <div className="h-px bg-slate-700/60" />
                        <div className="h-px bg-slate-700/60" />
                      </div>
                      <div className="w-3 h-1 bg-slate-600/80 mt-2 rounded-full" />
                    </div>
                  )}

                  {/* Coach / Locomotive Unit */}
                  <div className="relative flex flex-col items-center">
                    {/* Active Pointer Badge */}
                    {isSelected && (
                      <motion.div
                        layoutId="activeCoachTag"
                        className={`absolute -top-8 flex flex-col items-center pointer-events-none z-20`}
                      >
                        <span
                          className={`rp-keep-white text-[9px] font-mono font-extrabold px-2 py-0.5 rounded-md border whitespace-nowrap shadow-lg ${theme.badge}`}
                        >
                          {coach.code} • #{coach.position}
                        </span>
                        <div
                          className={`rp-keep-dark w-1.5 h-1.5 rotate-45 -mt-0.5 border-r border-b bg-slate-900 ${theme.border}`}
                        />
                      </motion.div>
                    )}

                    <motion.button
                      type="button"
                      whileHover={{ y: -4 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => onSelectCoach?.(coach)}
                      className={`relative cursor-pointer focus:outline-none transition-all duration-200 ${
                        isLoco ? "w-32 h-24" : "w-28 h-22"
                      } bg-gradient-to-b ${theme.bodyBg} border ${
                        isSelected ? theme.selectedRing : `${theme.border} hover:border-slate-300/60`
                      } ${
                        isLoco
                          ? facingRight
                            ? "rounded-tr-[28px] rounded-tl-md rounded-b-md"
                            : "rounded-tl-[28px] rounded-tr-md rounded-b-md"
                          : "rounded-t-md rounded-b-sm"
                      } shadow-lg flex flex-col justify-between overflow-visible`}
                    >
                      {/* Pantograph on Electric Loco */}
                      {isLoco && (
                        <div
                          className={`absolute -top-5 ${
                            facingRight ? "left-6" : "right-6"
                          } flex flex-col items-center pointer-events-none`}
                        >
                          <div className="w-6 h-0.5 bg-amber-300/90 rounded-full" />
                          <div className="w-4 h-4 border-x-2 border-t border-slate-400/80 -rotate-0 transform skew-x-[-18deg]" />
                        </div>
                      )}

                      {/* Colored Roof Cap */}
                      <div
                        className={`h-1.5 w-full ${theme.roof} ${
                          isLoco
                            ? facingRight
                              ? "rounded-tr-[26px] rounded-tl-sm"
                              : "rounded-tl-[26px] rounded-tr-sm"
                            : "rounded-t-sm"
                        } opacity-90`}
                      />

                      {/* Headlight glow for locomotive */}
                      {isLoco && (
                        <div
                          className={`absolute top-1/2 -translate-y-1/2 ${
                            facingRight ? "-right-1" : "-left-1"
                          } w-2 h-3 rounded-full bg-amber-200 shadow-[0_0_14px_6px_rgba(251,191,36,0.55)]`}
                        />
                      )}

                      {/* Upper windows / Cab windshield */}
                      {isLoco ? (
                        <div className="px-2.5 pt-2 flex items-center justify-between gap-2">
                          <div
                            className={`flex gap-1 ${
                              facingRight ? "order-2" : "order-1"
                            }`}
                          >
                            <div className="w-6 h-4 rounded-sm bg-sky-950/90 border border-sky-400/40" />
                            <div className="w-4 h-4 rounded-sm bg-sky-950/90 border border-sky-400/30" />
                          </div>
                          <div
                            className={`flex flex-col gap-1 flex-1 ${
                              facingRight ? "order-1" : "order-2"
                            }`}
                          >
                            <div className="h-0.5 bg-amber-400/50 rounded-full" />
                            <div className="h-0.5 bg-slate-600/80 rounded-full" />
                            <div className="h-0.5 bg-amber-400/30 rounded-full" />
                          </div>
                        </div>
                      ) : (
                        <div className="px-2 pt-2 flex items-center justify-between gap-1">
                          {[0, 1, 2, 3, 4].map((w) => (
                            <div
                              key={w}
                              className="flex-1 h-3.5 rounded-[2px] bg-sky-950/90 border border-sky-400/30 shadow-inner"
                            />
                          ))}
                        </div>
                      )}

                      {/* Coach Code Plate */}
                      <div className="flex items-center justify-between px-2.5 py-0.5">
                        <span className="rp-keep-white font-mono font-extrabold text-sm text-white tracking-wider leading-none">
                          {coach.code}
                        </span>
                        <span
                          className={`rp-keep-white text-[9px] font-mono font-bold px-1 py-0.5 rounded ${theme.badge} leading-tight`}
                        >
                          {coach.hasSeats ? `${coach.totalBerths}B` : theme.shortLabel}
                        </span>
                      </div>

                      {/* Bottom Livery Stripe */}
                      <div className={`h-1 w-full ${theme.stripe} mb-1.5 opacity-80`} />

                      {/* Position Tag */}
                      <div className="rp-keep-white absolute -bottom-[22px] left-1/2 -translate-x-1/2 text-[9px] font-mono text-slate-300 font-semibold whitespace-nowrap">
                        #{coach.position}
                      </div>

                      {/* Bogie Wheels */}
                      <div className="absolute -bottom-2 left-3 flex gap-1 pointer-events-none">
                        <span className="w-3 h-3 rounded-full bg-slate-800 border-2 border-slate-500" />
                        <span className="w-3 h-3 rounded-full bg-slate-800 border-2 border-slate-500" />
                      </div>
                      <div className="absolute -bottom-2 right-3 flex gap-1 pointer-events-none">
                        <span className="w-3 h-3 rounded-full bg-slate-800 border-2 border-slate-500" />
                        <span className="w-3 h-3 rounded-full bg-slate-800 border-2 border-slate-500" />
                      </div>
                    </motion.button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected Coach Spec Card */}
      {selectedCoach && selectedTheme && (
        <motion.div
          key={`${selectedCoach.position}-${selectedCoach.code}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className={`rounded-2xl border ${accentBorder} bg-[#0d1320]/95 p-5 sm:p-6 shadow-xl`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
            <div className="flex items-center gap-3.5">
              <div
                className={`w-12 h-12 rounded-xl border ${selectedTheme.border} ${selectedTheme.tint} flex items-center justify-center text-xl ${selectedTheme.accent} shrink-0`}
              >
                <SelectedIcon />
              </div>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h4 className="text-xl font-extrabold text-white tracking-tight">
                    Coach {selectedCoach.code}
                  </h4>
                  <span className={`font-mono text-xs font-bold px-2.5 py-0.5 rounded-md border ${selectedTheme.badge}`}>
                    {selectedCoach.classType || selectedTheme.shortLabel}
                  </span>
                  <span className="font-mono text-xs font-semibold text-slate-400">
                    Position #{selectedCoach.position} of {coaches.length}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  {selectedCoach.className || selectedTheme.fullName} — {selectedTheme.desc}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {selectedCoach.hasSeats ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                  <FaCheckCircle className="w-3 h-3" />
                  {selectedCoach.totalBerths} Bookable Berths
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-300">
                  <FaTimesCircle className="w-3 h-3 text-slate-400" />
                  Non-Passenger Unit
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
            {[
              { icon: FaSnowflake, label: "Climate Control", value: selectedTheme.acType },
              { icon: FaSuitcaseRolling, label: "Luggage Limit", value: selectedTheme.luggage },
              { icon: FaDoorOpen, label: "Access Doors", value: selectedTheme.doors },
              { icon: FaShieldAlt, label: "Key Amenities", value: selectedTheme.amenities },
            ].map((spec) => (
              <div
                key={spec.label}
                className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80"
              >
                <span className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 mb-1 ${accentText}`}>
                  <spec.icon className="w-2.5 h-2.5" />
                  {spec.label}
                </span>
                <p className="text-xs font-semibold text-slate-200 leading-snug">
                  {spec.value}
                </p>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Real Berth-by-Berth Coach Blueprint from RailRadar API! */}
      {activeBlueprint && (
        <CoachBlueprint coach={selectedCoach} blueprint={activeBlueprint} />
      )}
    </div>
  );
}
