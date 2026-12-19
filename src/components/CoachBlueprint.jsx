import { useMemo, useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaBed,
  FaChair,
  FaCrown,
  FaInfoCircle,
  FaSearch,
  FaTimes,
  FaWindowMaximize,
  FaBolt,
  FaLightbulb,
  FaClock,
  FaMapPin,
  FaVolumeMute,
  FaRestroom,
  FaShower,
} from "react-icons/fa";

const BERTH_META = {
  LB: {
    short: "LB",
    label: "Lower Berth",
    tip: "Easy access & daytime sitting window seat.",
    bed: "from-[#1e4d46] via-[#1a5c52] to-[#123d37]",
    border: "border-emerald-400/55",
    sheet: "bg-emerald-300/20",
    pill: "bg-emerald-500/18 border-emerald-400/45 text-emerald-200",
    ring: "#34d399",
  },
  MB: {
    short: "MB",
    label: "Middle Berth",
    tip: "Folds down between LB & UB during sleeping hours (10 PM–6 AM).",
    bed: "from-[#5c4318] via-[#6b4d1a] to-[#463210]",
    border: "border-amber-400/55",
    sheet: "bg-amber-200/20",
    pill: "bg-amber-500/18 border-amber-400/45 text-amber-200",
    ring: "#fbbf24",
  },
  UB: {
    short: "UB",
    label: "Upper Berth",
    tip: "Quiet & private — sleep anytime without daytime folding.",
    bed: "from-[#1a3e5c] via-[#1c4b70] to-[#122d44]",
    border: "border-sky-400/55",
    sheet: "bg-sky-200/20",
    pill: "bg-sky-500/18 border-sky-400/45 text-sky-200",
    ring: "#38bdf8",
  },
  SL: {
    short: "SL",
    label: "Side Lower",
    tip: "Panoramic window view & flexible daytime sitting space.",
    bed: "from-[#3a2860] via-[#453072] to-[#2a1c47]",
    border: "border-violet-400/55",
    sheet: "bg-violet-200/20",
    pill: "bg-violet-500/18 border-violet-400/45 text-violet-200",
    ring: "#a78bfa",
  },
  SU: {
    short: "SU",
    label: "Side Upper",
    tip: "Private corridor-side upper berth — great for solo travelers.",
    bed: "from-[#5b2144] via-[#6e2752] to-[#401630]",
    border: "border-pink-400/55",
    sheet: "bg-pink-200/20",
    pill: "bg-pink-500/18 border-pink-400/45 text-pink-200",
    ring: "#f472b6",
  },
  WS: {
    short: "WS",
    label: "Window Seat",
    tip: "Direct window view with side armrest & wall charging slot.",
    bed: "from-[#164e4a] via-[#1b635e] to-[#0f3835]",
    border: "border-teal-400/55",
    sheet: "bg-teal-200/20",
    pill: "bg-teal-500/18 border-teal-400/45 text-teal-200",
    ring: "#2dd4bf",
  },
  MS: {
    short: "MS",
    label: "Middle Seat",
    tip: "Center seat in a 3-seat bench — shared armrests.",
    bed: "from-[#334155] via-[#3f4e63] to-[#25303f]",
    border: "border-slate-400/50",
    sheet: "bg-slate-200/15",
    pill: "bg-slate-500/20 border-slate-400/45 text-slate-200",
    ring: "#94a3b8",
  },
  AS: {
    short: "AS",
    label: "Aisle Seat",
    tip: "Easy walkway access & extra leg stretch into the aisle.",
    bed: "from-[#164e63] via-[#1a5f78] to-[#0f3847]",
    border: "border-cyan-400/55",
    sheet: "bg-cyan-200/20",
    pill: "bg-cyan-500/18 border-cyan-400/45 text-cyan-200",
    ring: "#22d3ee",
  },
};

const getBerthMeta = (type = "") => {
  const key = String(type).toUpperCase();
  return (
    BERTH_META[key] || {
      short: key.slice(0, 2) || "S",
      label: key || "Seat",
      tip: "Standard reserved seat/berth position.",
      bed: "from-[#312e81] via-[#3730a3] to-[#1e1b4b]",
      border: "border-indigo-400/55",
      sheet: "bg-indigo-200/20",
      pill: "bg-indigo-500/18 border-indigo-400/45 text-indigo-200",
      ring: "#818cf8",
    }
  );
};

/** Realistic top-down padded mattress berth with crisp white pillow & blanket fold */
function MattressBerth({ berth, isSelected, onClick, isSide = false, wide = false, sidePillow = "left", seatRef }) {
  const meta = getBerthMeta(berth.type);
  return (
    <motion.button
      ref={seatRef}
      type="button"
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.96 }}
      onClick={() => onClick(berth)}
      title={`Berth #${berth.number} — ${meta.label}`}
      style={
        isSelected
          ? { boxShadow: `0 0 0 2px #ffffff, 0 0 18px ${meta.ring}` }
          : { boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18), 0 3px 6px rgba(0,0,0,0.4)" }
      }
      className={`relative rounded-[7px] border bg-gradient-to-b ${meta.bed} ${meta.border} cursor-pointer select-none overflow-hidden flex items-center justify-between transition-shadow ${
        isSide
          ? "w-full h-[31px] px-2.5"
          : wide
            ? "w-[74px] h-[34px] px-2"
            : "w-[62px] h-[30px] px-1.5"
      }`}
    >
      {/* Realistic Soft White Pillow tucked at head end */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-[4px] bottom-[4px] w-[7px] rounded-[3px] bg-gradient-to-r from-white/90 to-slate-200/80 shadow-sm ${
          sidePillow === "right" ? "right-[3px]" : "left-[3px]"
        }`}
      />
      {/* Subtle Blanket / Sheet Fold Line */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 bottom-0 w-px ${meta.sheet} ${
          sidePillow === "right" ? "right-[16px]" : "left-[16px]"
        }`}
      />

      <span
        className={`relative z-10 font-mono font-extrabold text-[11px] text-white rp-keep-white leading-none ${
          sidePillow === "right" ? "pl-0.5" : "pl-[11px]"
        }`}
      >
        {berth.number}
      </span>
      <span
        className={`relative z-10 font-mono font-bold uppercase text-[8px] tracking-wider text-white/85 rp-keep-white leading-none ${
          sidePillow === "right" ? "pr-[11px]" : ""
        }`}
      >
        {isSide ? meta.label : meta.short}
      </span>
    </motion.button>
  );
}

/** Realistic top-down contoured cushioned chair-car seat */
function RealisticChairSeat({ seat, isSelected, onClick, isExec = false, seatRef }) {
  const meta = getBerthMeta(seat.type);
  return (
    <motion.button
      ref={seatRef}
      type="button"
      whileHover={{ y: -2, scale: 1.07 }}
      whileTap={{ scale: 0.95 }}
      onClick={() => onClick(seat)}
      title={`Seat #${seat.number} — ${meta.label}`}
      style={
        isSelected
          ? { filter: `drop-shadow(0 0 8px ${meta.ring})` }
          : { filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.45))" }
      }
      className="relative cursor-pointer p-0 bg-transparent border-0 leading-none select-none"
    >
      <svg
        width={isExec ? "48" : "40"}
        height={isExec ? "44" : "38"}
        viewBox="0 0 44 42"
        fill="none"
        aria-hidden="true"
      >
        {/* Padded Armrests */}
        <rect x="2" y="13" width="4.5" height="22" rx="2.2" fill="#475569" stroke="#94a3b8" strokeWidth="0.6" />
        <rect x="37.5" y="13" width="4.5" height="22" rx="2.2" fill="#475569" stroke="#94a3b8" strokeWidth="0.6" />
        {/* Seat Cushion */}
        <rect
          x="6.5"
          y="12"
          width="31"
          height="26"
          rx="6"
          fill={`${meta.ring}55`}
          stroke={isSelected ? "#ffffff" : meta.ring}
          strokeWidth={isSelected ? "2" : "1.1"}
        />
        {/* White Anti-Macassar Headrest Cover (real Shatabdi/Vande Bharat feel!) */}
        <rect
          x="9"
          y="3.5"
          width="26"
          height="9.5"
          rx="4.5"
          fill="#f1f5f9"
          fillOpacity={isSelected ? "1" : "0.86"}
          stroke={isSelected ? "#ffffff" : "#cbd5e1"}
          strokeWidth="0.6"
        />
        <text
          x="22"
          y="26.5"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="11.5"
          fontWeight="800"
          fontFamily="JetBrains Mono, monospace"
        >
          {seat.number}
        </text>
        <text
          x="22"
          y="34.5"
          textAnchor="middle"
          fill="#e2e8f0"
          fontSize="6.5"
          fontWeight="700"
          fontFamily="JetBrains Mono, monospace"
        >
          {meta.short[0]}
        </text>
      </svg>
    </motion.button>
  );
}

/** Returns honest, practical Indian Railways per-berth/seat guide (not live per-seat API data) */
function getSeatDetails(berth, layoutKind, cabinNumber, totalCabins) {
  const t = String(berth?.type || "").toUpperCase();
  const isFirstAC = layoutKind === "1A";
  const isTwoTier = layoutKind === "2A";
  const isExec = layoutKind === "EC";
  const isChair = layoutKind === "CC" || layoutKind === "EC";
  const isSleeperNonAC = layoutKind === "SL" || layoutKind === "2S";

  const charging = isFirstAC || isExec
    ? "Individual socket & USB port"
    : isTwoTier
      ? "Individual berth socket (most LHB)"
      : isChair
        ? "Shared row socket near window"
        : isSleeperNonAC
          ? "Shared bay wall socket (limited)"
          : "Bay charging socket (window wall)";

  const windowInfo =
    t === "LB" || t === "SL" || t === "WS"
      ? "Direct full window view"
      : t === "SU"
        ? "High corridor-side window"
        : t === "AS"
          ? "Aisle side (view across row)"
          : t === "MS"
            ? "Middle seat (partial view)"
            : "Shared main bay window";

  const lightAc = isFirstAC
    ? "Personal lamp + cabin AC control"
    : isTwoTier
      ? "Reading lamp + AC vent"
      : isExec
        ? "Overhead LED + central AC"
        : isSleeperNonAC
          ? "Ceiling fan + open window breeze"
          : "Central AC vent + night LED";

  const daytimeRule =
    t === "MB"
      ? "Folds up daytime (10 PM–6 AM sleep)"
      : t === "UB" || t === "SU"
        ? "Sleep anytime (no folding)"
        : t === "LB" || t === "SL"
          ? "Daytime shared sitting berth"
          : isChair
            ? "Full-day reclining chair seat"
            : "Reserved berth";

  const cabNum = Number(cabinNumber) || 1;
  const nearDoor = cabNum === 1 || cabNum === totalCabins;
  const locationLabel =
    cabNum === 1
      ? "Near Entry / Toilet"
      : cabNum === totalCabins
        ? "Near Exit / Toilet"
        : "Mid-Coach (Quieter)";

  return { charging, windowInfo, lightAc, daytimeRule, nearDoor, locationLabel };
}

/**
 * Realistic top-down coach end vestibule aligned 1:1 with the adjacent bay rows!
 * Top row: WC | Middle row: ENTRY/EXIT dead-level with aisle | Bottom row: WC
 */
function CoachVestibule({ side = "left", isFirstAC = false, isChairCar = false }) {
  const isLeft = side === "left";
  return (
    <div
      className={`relative w-[74px] shrink-0 flex flex-col justify-between bg-gradient-to-b from-[#172032] via-[#121927] to-[#172032] ${
        isLeft ? "border-r-2 border-slate-500/70" : "border-l-2 border-slate-500/70"
      }`}
    >
      {/* Top Row — Washroom / Shower aligned with Main Bay / Top Seat Row */}
      <div className="flex-1 flex items-center justify-center px-2 pt-3 pb-2">
        <div
          title={isFirstAC ? "Shower Room" : "Bio-Toilet / Washroom"}
          className="w-full h-[56px] rounded-lg border border-slate-600/80 bg-[#0d1320] flex flex-col items-center justify-center gap-1.5"
        >
          {isFirstAC ? (
            <FaShower className="w-4 h-4 text-sky-300" />
          ) : (
            <FaRestroom className="w-4 h-4 text-sky-300" />
          )}
          <span className="text-[7px] font-mono font-bold text-sky-200 tracking-wider uppercase">
            {isFirstAC ? "SHOWER" : "TOILET"}
          </span>
        </div>
      </div>

      {/* Middle Row — ENTRY / EXIT aligned DEAD-LEVEL with the continuous walkway aisle! */}
      <div
        className={`relative bg-[#1a2438] border-y border-slate-600/60 flex items-center justify-center ${
          isFirstAC ? "h-10" : isChairCar ? "h-8 my-2" : "h-7"
        }`}
      >
        <span className="text-[8px] font-mono font-extrabold text-amber-300 tracking-[0.18em] uppercase">
          {isLeft ? "ENTRY" : "EXIT"}
        </span>
        {/* Amber Door Step Indicator aligned right on the doorway seam */}
        <span
          className={`absolute top-1/2 -translate-y-1/2 w-[5px] h-5 rounded-full bg-amber-400/90 shadow-[0_0_8px_rgba(251,191,36,0.5)] ${
            isLeft ? "right-[-3.5px]" : "left-[-3.5px]"
          }`}
          title={isLeft ? "Entry Door" : "Exit Door"}
        />
      </div>

      {/* Bottom Row — Bio-Toilet aligned with Side Berths / Bottom Seat Row */}
      <div
        className={`flex items-center justify-center px-2 ${
          isFirstAC ? "hidden" : isChairCar ? "flex-1 pt-2 pb-3" : "pt-2.5 pb-4 min-h-[94px] bg-[#11192a]"
        }`}
      >
        <div
          title="Bio-Toilet / Washroom"
          className="w-full h-[56px] rounded-lg border border-slate-600/80 bg-[#0d1320] flex flex-col items-center justify-center gap-1.5"
        >
          <FaRestroom className="w-4 h-4 text-sky-300" />
          <span className="text-[7px] font-mono font-bold text-sky-200 tracking-wider uppercase">
            TOILET
          </span>
        </div>
      </div>
    </div>
  );
}

export default function CoachBlueprint({ coach, blueprint }) {
  const coachKey = `${coach?.position}-${coach?.code}`;
  const [prevCoachKey, setPrevCoachKey] = useState(coachKey);
  const [findQuery, setFindQuery] = useState("");
  const [selectedBerth, setSelectedBerth] = useState(null);
  const seatRefs = useRef({});
  const scrollRef = useRef(null);

  if (coachKey !== prevCoachKey) {
    setPrevCoachKey(coachKey);
    setFindQuery("");
    setSelectedBerth(null);
  }

  const clsCode = String(coach?.classType || blueprint?.classCode || "").toUpperCase();
  const clsName = String(blueprint?.className || coach?.className || "").toLowerCase();

  const layoutKind = useMemo(() => {
    if (clsCode === "1A" || clsName.includes("first ac") || clsName.includes("ac first")) return "1A";
    if (clsCode === "2A" || clsName.includes("2-tier") || clsName.includes("2 tier")) return "2A";
    if (clsCode === "EC" || clsCode === "EA" || clsName.includes("executive") || clsName.includes("anubhuti")) return "EC";
    const hasSleeper = blueprint?.cabins?.some(
      (c) => (c.main?.length || 0) > 0 || (c.side?.length || 0) > 0
    );
    if (!hasSleeper || clsCode === "CC" || clsCode === "2S" || clsName.includes("chair")) return "CC";
    return clsCode || "3A";
  }, [clsCode, clsName, blueprint]);

  const allBerthsMap = useMemo(() => {
    const map = new Map();
    for (const cabin of blueprint?.cabins || []) {
      const addList = (list, zone) => {
        for (const b of list || []) {
          map.set(String(b.number), { ...b, cabinNumber: cabin.cabinNumber, zone });
        }
      };
      addList(cabin.main, "Main Bay");
      addList(cabin.side, "Side Corridor");
      addList(cabin.seats, "Row");
    }
    return map;
  }, [blueprint]);

  const berthStats = useMemo(() => {
    const counts = {};
    for (const b of allBerthsMap.values()) {
      const key = String(b.type || "SEAT").toUpperCase();
      counts[key] = (counts[key] || 0) + 1;
    }
    return Object.entries(counts);
  }, [allBerthsMap]);

  useEffect(() => {
    const q = findQuery.trim();
    if (!q || !allBerthsMap.has(q)) return;
    const match = allBerthsMap.get(q);
    const t = setTimeout(() => {
      setSelectedBerth(match);
      const el = seatRefs.current[q];
      if (el) el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }, 0);
    return () => clearTimeout(t);
  }, [findQuery, allBerthsMap]);

  if (!blueprint?.cabins?.length) return null;

  const isChairCar = layoutKind === "CC" || layoutKind === "EC";
  const isFirstAC = layoutKind === "1A";
  const isTwoTier = layoutKind === "2A";
  const isExec = layoutKind === "EC";

  const HeaderIcon = isFirstAC ? FaCrown : isChairCar ? FaChair : FaBed;
  const layoutLabel = isFirstAC
    ? "Private Cabins & Coupes (1A)"
    : isTwoTier
      ? "6-Berth Curtained Bays (2A)"
      : isExec
        ? "2×2 Executive Chair Car"
        : isChairCar
          ? "3×2 Reclining Chair Car"
          : `${blueprint.className || coach?.className || "8-Berth Open Bays"}`;

  const selectedMeta = selectedBerth ? getBerthMeta(selectedBerth.type) : null;

  const handleSelect = (b, cabinNumber, zone) => {
    setSelectedBerth({ ...b, cabinNumber, zone });
    setFindQuery(String(b.number));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="card-3d rounded-3xl p-5 sm:p-6"
    >
      {/* Header + Find Seat + Legend */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-slate-100 mb-5">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-2xl bg-gradient-to-br ${
              isFirstAC
                ? "from-rose-400 to-pink-600"
                : isExec
                  ? "from-fuchsia-400 to-purple-600"
                  : isChairCar
                    ? "from-teal-400 to-sky-500"
                    : isTwoTier
                      ? "from-sky-400 to-blue-600"
                      : "from-cyan-400 to-indigo-500"
            } icon-3d flex items-center justify-center shrink-0`}
          >
            <HeaderIcon className="w-4 h-4 rp-keep-white text-white" />
          </div>
          <div>
            <h4 className="text-base font-extrabold text-slate-900 flex items-center gap-2 flex-wrap">
              <span>Coach {coach?.code} — {isChairCar ? "Seat Map" : "Coach Layout"}</span>
              <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700">
                {blueprint.totalBerths || coach?.totalBerths} {isChairCar ? "Seats" : "Berths"}
              </span>
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              {layoutLabel} • Tap any {isChairCar ? "seat" : "berth"} to highlight
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex items-center bg-slate-50 border border-slate-200 rounded-full px-3 py-1.5">
            <FaSearch className="w-3 h-3 text-slate-400 mr-2 shrink-0" />
            <input
              type="text"
              inputMode="numeric"
              value={findQuery}
              onChange={(e) => setFindQuery(e.target.value.replace(/\D/g, ""))}
              placeholder={`Find ${isChairCar ? "seat" : "berth"} #`}
              className="bg-transparent text-xs font-mono font-semibold text-slate-900 placeholder-slate-400 focus:outline-none w-28"
            />
            {findQuery && (
              <button
                type="button"
                onClick={() => {
                  setFindQuery("");
                  setSelectedBerth(null);
                }}
                className="text-slate-400 hover:text-slate-600 cursor-pointer ml-1"
                aria-label="Clear seat search"
              >
                <FaTimes className="w-2.5 h-2.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {berthStats.map(([type, count]) => {
              const st = getBerthMeta(type);
              return (
                <span
                  key={type}
                  className={`rp-keep-white inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${st.pill} bg-slate-900 rp-keep-dark`}
                  title={`${st.label}: ${count}`}
                >
                  <span>{type}</span>
                  <span className="opacity-70">×{count}</span>
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Key Legend Cue */}
      <div className="flex items-center justify-between text-[9px] font-mono font-bold uppercase tracking-wider text-slate-400 px-2 mb-1.5">
        <span>◀ Engine Side</span>
        <span className="inline-flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <FaWindowMaximize className="w-2.5 h-2.5 text-sky-400" /> Window
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-1.5 rounded-full bg-amber-400 inline-block" /> Door
          </span>
        </span>
        <span>Guard Side ▶</span>
      </div>

      {/* REAL Continuous Top-Down Metallic Coach Hull */}
      <div className="rp-keep-dark rounded-[24px] bg-gradient-to-b from-[#475569] via-[#1e293b] to-[#475569] p-[3px] shadow-2xl overflow-hidden">
        <div
          ref={scrollRef}
          className="overflow-x-auto overflow-y-hidden custom-scrollbar rounded-[21px] bg-[#0f1623]"
        >
          {/* Single continuous coach floor — NO separate floating bay boxes! */}
          <div className="inline-flex items-stretch min-w-full">
            {/* Left End Vestibule & Washrooms (dead-level with aisle!) */}
            <CoachVestibule side="left" isFirstAC={isFirstAC} isChairCar={isChairCar} />

            {/* Continuous Bay/Row Corridor Section */}
            <div className="flex items-stretch flex-1">
              {blueprint.cabins.map((cabin, idx) => {
                const main = cabin.main || [];
                const side = cabin.side || [];
                const seats = cabin.seats || [];
                const isLast = idx === blueprint.cabins.length - 1;

                // ---- CHAIR CAR (CC / 2S / EC / EA) ----
                if (isChairCar) {
                  const splitIdx = isExec
                    ? Math.ceil(seats.length / 2)
                    : seats.length >= 5
                      ? 3
                      : Math.ceil(seats.length / 2);
                  const topRow = seats.slice(0, splitIdx);
                  const botRow = seats.slice(splitIdx);

                  return (
                    <div
                      key={cabin.cabinNumber}
                      className={`relative shrink-0 flex flex-col justify-between items-center px-3 py-3.5 ${
                        !isLast ? "border-r border-slate-700/45" : ""
                      }`}
                    >
                      {/* Top window centered per row */}
                      <span className="w-10 h-[4px] rounded-b bg-sky-400/75 shadow-[0_0_8px_rgba(56,189,248,0.45)] absolute top-0 left-1/2 -translate-x-1/2" />

                      <div className="flex flex-col gap-1.5">
                        {topRow.map((s) => (
                          <RealisticChairSeat
                            key={s.number}
                            seat={s}
                            isExec={isExec}
                            isSelected={String(selectedBerth?.number) === String(s.number)}
                            onClick={(b) => handleSelect(b, cabin.cabinNumber, "Window Side")}
                            seatRef={(el) => {
                              seatRefs.current[String(s.number)] = el;
                            }}
                          />
                        ))}
                      </div>

                      {/* Continuous carpeted central aisle */}
                      <div className="w-[calc(100%+24px)] -mx-3 my-2 h-8 bg-[#182133] border-y border-slate-700/50 flex items-center justify-center">
                        <span className="text-[8px] font-mono font-bold text-slate-400 tracking-widest">
                          R{cabin.cabinNumber}
                        </span>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        {botRow.map((s) => (
                          <RealisticChairSeat
                            key={s.number}
                            seat={s}
                            isExec={isExec}
                            isSelected={String(selectedBerth?.number) === String(s.number)}
                            onClick={(b) => handleSelect(b, cabin.cabinNumber, "Opposite Side")}
                            seatRef={(el) => {
                              seatRefs.current[String(s.number)] = el;
                            }}
                          />
                        ))}
                      </div>

                      {/* Bottom window centered per row */}
                      <span className="w-10 h-[4px] rounded-t bg-sky-400/75 shadow-[0_0_8px_rgba(56,189,248,0.45)] absolute bottom-0 left-1/2 -translate-x-1/2" />
                    </div>
                  );
                }

                // ---- FIRST AC (1A): Real lockable cabins & coupes + side walkway ----
                if (isFirstAC) {
                  const isCoupe = main.length <= 2;
                  const half = Math.ceil(main.length / 2);
                  const leftWall = main.slice(0, half);
                  const rightWall = main.slice(half);

                  return (
                    <div
                      key={cabin.cabinNumber}
                      className={`relative shrink-0 flex flex-col justify-between min-w-[172px] ${
                        !isLast ? "border-r-2 border-slate-500/80" : ""
                      }`}
                    >
                      {/* Top window aligned strictly with cabin */}
                      <span className="w-24 h-[5px] rounded-b bg-sky-400/80 shadow-[0_0_10px_rgba(56,189,248,0.45)] absolute top-0 left-1/2 -translate-x-1/2" />

                      <div className="px-3 pt-4 pb-3 flex-1 flex flex-col justify-between gap-2 bg-rose-950/15">
                        <div className="flex items-center justify-between text-[8px] font-mono font-bold text-rose-300 uppercase tracking-wider">
                          <span>
                            {isCoupe ? "Coupe" : "Cabin"} {String.fromCharCode(64 + (Number(cabin.cabinNumber) || 1))}
                          </span>
                          <span className="opacity-70">{main.length}B</span>
                        </div>
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex flex-col gap-1.5">
                            {leftWall.map((b) => (
                              <MattressBerth
                                key={b.number}
                                berth={b}
                                wide
                                sidePillow="left"
                                isSelected={String(selectedBerth?.number) === String(b.number)}
                                onClick={(item) =>
                                  handleSelect(item, cabin.cabinNumber, isCoupe ? "Private Coupe" : "Private Cabin")
                                }
                                seatRef={(el) => {
                                  seatRefs.current[String(b.number)] = el;
                                }}
                              />
                            ))}
                          </div>
                          <div className="flex flex-col gap-1.5">
                            {rightWall.map((b) => (
                              <MattressBerth
                                key={b.number}
                                berth={b}
                                wide
                                sidePillow="right"
                                isSelected={String(selectedBerth?.number) === String(b.number)}
                                onClick={(item) =>
                                  handleSelect(item, cabin.cabinNumber, isCoupe ? "Private Coupe" : "Private Cabin")
                                }
                                seatRef={(el) => {
                                  seatRefs.current[String(b.number)] = el;
                                }}
                              />
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Lockable sliding door wall + continuous side corridor */}
                      <div className="relative h-10 bg-[#182133] border-t-2 border-rose-400/50 flex items-center justify-center">
                        <span className="absolute -top-[3px] left-1/2 -translate-x-1/2 w-10 h-[5px] rounded-full bg-rose-300/90" title="Lockable Sliding Door" />
                        <span className="text-[8px] font-mono font-bold text-slate-400 uppercase tracking-widest">
                          Side Corridor
                        </span>
                      </div>

                      <span className="w-16 h-[5px] rounded-t bg-sky-400/65 absolute bottom-0 left-1/2 -translate-x-1/2" />
                    </div>
                  );
                }

                // ---- 2A / 3A / 3E / SL: Real continuous LHB coach bays + continuous aisle! ----
                const half = Math.ceil(main.length / 2);
                const leftMain = main.slice(0, half);
                const rightMain = main.slice(half);

                return (
                  <div
                    key={cabin.cabinNumber}
                    className={`relative shrink-0 flex flex-col justify-between min-w-[162px] ${
                      !isLast ? "border-r-2 border-slate-500/75" : ""
                    }`}
                  >
                    {/* Top Recessed Window Glass Frame aligned strictly with this Bay! */}
                    <span className="w-24 h-[5px] rounded-b bg-sky-400/80 shadow-[0_0_10px_rgba(56,189,248,0.45)] absolute top-0 left-1/2 -translate-x-1/2" />

                    {/* Main Facing Bay Zone (Left 3-tier & Right 3-tier mattresses) */}
                    <div className="px-3 pt-4 pb-3 flex items-start justify-between gap-4">
                      <div className="flex flex-col gap-1.5">
                        {leftMain.map((b) => (
                          <MattressBerth
                            key={b.number}
                            berth={b}
                            sidePillow="left"
                            isSelected={String(selectedBerth?.number) === String(b.number)}
                            onClick={(item) => handleSelect(item, cabin.cabinNumber, "Main Bay")}
                            seatRef={(el) => {
                              seatRefs.current[String(b.number)] = el;
                            }}
                          />
                        ))}
                      </div>

                      <div className="flex flex-col gap-1.5">
                        {rightMain.map((b) => (
                          <MattressBerth
                            key={b.number}
                            berth={b}
                            sidePillow="right"
                            isSelected={String(selectedBerth?.number) === String(b.number)}
                            onClick={(item) => handleSelect(item, cabin.cabinNumber, "Main Bay")}
                            seatRef={(el) => {
                              seatRefs.current[String(b.number)] = el;
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Real Continuous Textured Walkway Aisle (connects seamlessly across ENTIRE coach!) */}
                    <div className="relative h-7 bg-[#1a2438] border-y border-slate-600/60 flex items-center justify-center">
                      {isTwoTier && (
                        <span className="absolute inset-x-3 top-0 h-[2px] border-t border-dashed border-sky-300/60" />
                      )}
                      <span className="text-[7.5px] font-mono font-bold text-slate-300/85 uppercase tracking-[0.18em]">
                        {isTwoTier ? `Bay ${cabin.cabinNumber} • Curtain` : `Bay ${cabin.cabinNumber}`}
                      </span>
                    </div>

                    {/* Side Berths Zone (continuous corridor wall — exact matching height with WC row!) */}
                    <div className="px-3 pt-2.5 pb-4 flex flex-col gap-1.5 bg-[#11192a] min-h-[94px] justify-center">
                      {side.length > 0 ? (
                        side.map((b) => (
                          <MattressBerth
                            key={b.number}
                            berth={b}
                            isSide
                            sidePillow="left"
                            isSelected={String(selectedBerth?.number) === String(b.number)}
                            onClick={(item) => handleSelect(item, cabin.cabinNumber, "Side Corridor")}
                            seatRef={(el) => {
                              seatRefs.current[String(b.number)] = el;
                            }}
                          />
                        ))
                      ) : (
                        <div className="h-[31px] flex items-center justify-center text-[8px] font-mono text-slate-500 uppercase">
                          Passage
                        </div>
                      )}
                    </div>

                    {/* Bottom Recessed Window Glass Frame aligned strictly with Side Berths! */}
                    <span className="w-24 h-[5px] rounded-t bg-sky-400/80 shadow-[0_0_10px_rgba(56,189,248,0.45)] absolute bottom-0 left-1/2 -translate-x-1/2" />
                  </div>
                );
              })}
            </div>

            {/* Right End Vestibule & Washrooms (dead-level with aisle!) */}
            <CoachVestibule side="right" isFirstAC={isFirstAC} isChairCar={isChairCar} />
          </div>
        </div>
      </div>

      {/* Informative Selected Seat / Berth Details Card */}
      <AnimatePresence>
        {selectedBerth && selectedMeta && (() => {
          const details = getSeatDetails(
            selectedBerth,
            layoutKind,
            selectedBerth.cabinNumber,
            blueprint.cabins.length
          );
          return (
            <motion.div
              key={selectedBerth.number}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="mt-4 p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className="w-12 h-12 rounded-2xl flex items-center justify-center font-mono text-lg font-extrabold text-white rp-keep-white shrink-0 shadow-md"
                    style={{ backgroundColor: selectedMeta.ring }}
                  >
                    {selectedBerth.number}
                  </span>
                  <div>
                    <p className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2 flex-wrap">
                      <span>{selectedMeta.label}</span>
                      <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700">
                        {isChairCar ? `Row ${selectedBerth.cabinNumber}` : `Bay ${selectedBerth.cabinNumber}`} • {selectedBerth.zone}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          details.nearDoor
                            ? "bg-amber-50 border-amber-200 text-amber-700"
                            : "bg-emerald-50 border-emerald-200 text-emerald-700"
                        }`}
                      >
                        {details.nearDoor ? (
                          <FaMapPin className="w-2.5 h-2.5" />
                        ) : (
                          <FaVolumeMute className="w-2.5 h-2.5" />
                        )}
                        {details.locationLabel}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">{selectedMeta.tip}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBerth(null);
                    setFindQuery("");
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer self-start sm:self-center shrink-0"
                >
                  Clear
                </button>
              </div>

              {/* 4-Column Practical Amenity Guide */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-3 border-t border-slate-200/80">
                {[
                  { Icon: FaBolt, label: "Charging Socket", value: details.charging, color: "text-amber-500" },
                  { Icon: FaWindowMaximize, label: "Window View", value: details.windowInfo, color: "text-sky-500" },
                  { Icon: FaLightbulb, label: "Light & Climate", value: details.lightAc, color: "text-emerald-500" },
                  { Icon: FaClock, label: "Daytime / Rule", value: details.daytimeRule, color: "text-indigo-500" },
                ].map(({ Icon, label, value, color }) => (
                  <div
                    key={label}
                    className="p-3 rounded-xl bg-white border border-slate-200/80"
                  >
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <Icon className={`w-2.5 h-2.5 ${color} shrink-0`} />
                      {label}
                    </span>
                    <p className="text-xs font-bold text-slate-800 mt-1 leading-snug">
                      {value}
                    </p>
                  </div>
                ))}
              </div>

              <p className="text-[10px] font-mono text-slate-400">
                * Seat number, type &amp; bay come live from RailRadar blueprints. Charging/window/AC details are typical {layoutKind} LHB coach standards (not provided per-seat by the API).
              </p>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      <p className="mt-3 text-[11px] text-slate-500 flex items-center gap-1.5">
        <FaInfoCircle className="w-3 h-3 text-indigo-400 shrink-0" />
        <span>
          Realistic top-down {layoutKind} coach layout from RailRadar blueprints. Individual coach configurations may vary slightly.
        </span>
      </p>
    </motion.div>
  );
}
