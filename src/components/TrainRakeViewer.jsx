import { useRef, useState, useEffect, useMemo } from "react";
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
 * Automatically detects the authentic Indian Railways train family & livery
 * from trainName / number so Vande Bharat, Rajdhani, Shatabdi, Duronto, Tejas,
 * Garib Rath, EMU/MEMU Local, and standard LHB/WAP-7 each get their REAL design!
 */
function detectTrainFamily(trainName = "", coaches = []) {
  const name = String(trainName).toLowerCase();

  if (name.includes("vande bharat") || name.includes("train 18")) {
    return {
      id: "vande-bharat",
      label: "Vande Bharat EMU",
      badgeCls: "bg-sky-500/15 border-sky-400/40 text-sky-300",
      locoLabel: "VB DTC",
      isEMU: true,
      isVandeBharat: true,
      shellTop: "#ffffff",
      shellMid: "#e2e8f0",
      shellBot: "#cbd5e1",
      band: "#1d4ed8",
      band2: "#0284c7",
      accent: "#38bdf8",
      roofTop: "#cbd5e1",
      roofBot: "#475569",
      winTint: "#bae6fd",
      headerText: "25kV AC • Vande Bharat Aerodynamic Trainset",
    };
  }

  if (name.includes("rajdhani")) {
    return {
      id: "rajdhani",
      label: "Rajdhani LHB",
      badgeCls: "bg-rose-500/15 border-rose-400/40 text-rose-300",
      locoLabel: "WAP-7",
      band: "#dc2626",
      band2: "#991b1b",
      accent: "#fca5a5",
      headerText: "Overhead Catenary 25kV AC • Rajdhani LHB / WAP-7",
    };
  }

  if (name.includes("shatabdi") && !name.includes("jan shatabdi")) {
    return {
      id: "shatabdi",
      label: "Shatabdi LHB",
      badgeCls: "bg-sky-500/15 border-sky-400/40 text-sky-300",
      locoLabel: "WAP-5",
      band: "#0284c7",
      band2: "#0369a1",
      accent: "#7dd3fc",
      headerText: "Overhead Catenary 25kV AC • Shatabdi LHB / WAP-5",
    };
  }

  if (name.includes("duronto")) {
    return {
      id: "duronto",
      label: "Duronto LHB",
      badgeCls: "bg-emerald-500/15 border-emerald-400/40 text-emerald-300",
      locoLabel: "WAP-7",
      band: "#059669",
      band2: "#ca8a04",
      accent: "#fde047",
      headerText: "Overhead Catenary 25kV AC • Duronto Express / WAP-7",
    };
  }

  if (name.includes("tejas")) {
    return {
      id: "tejas",
      label: "Tejas LHB",
      badgeCls: "bg-amber-500/15 border-amber-400/40 text-amber-300",
      locoLabel: "WAP-7",
      band: "#d97706",
      band2: "#b45309",
      accent: "#fde68a",
      headerText: "Overhead Catenary 25kV AC • Tejas Express / WAP-7",
    };
  }

  if (name.includes("humsafar")) {
    return {
      id: "humsafar",
      label: "Humsafar LHB",
      badgeCls: "bg-blue-500/15 border-blue-400/40 text-blue-300",
      locoLabel: "WAP-7",
      band: "#1d4ed8",
      band2: "#0e7490",
      accent: "#67e8f9",
      headerText: "Overhead Catenary 25kV AC • Humsafar Express / WAP-7",
    };
  }

  if (name.includes("garib rath")) {
    return {
      id: "garib-rath",
      label: "Garib Rath",
      badgeCls: "bg-lime-500/15 border-lime-400/40 text-lime-300",
      locoLabel: "WAP-7",
      band: "#15803d",
      band2: "#a16207",
      accent: "#facc15",
      headerText: "Overhead Catenary 25kV AC • Garib Rath / WAP-7",
    };
  }

  if (name.includes("amrit bharat")) {
    return {
      id: "amrit-bharat",
      label: "Amrit Bharat",
      badgeCls: "bg-orange-500/15 border-orange-400/40 text-orange-300",
      locoLabel: "WAP-5",
      band: "#ea580c",
      band2: "#9a3412",
      accent: "#fdba74",
      headerText: "Push-Pull 25kV AC • Amrit Bharat Express",
    };
  }

  const looksLocal =
    name.includes("emu") ||
    name.includes("memu") ||
    name.includes("local") ||
    name.includes("suburban") ||
    name.includes("demu") ||
    (coaches.length > 0 &&
      coaches.every((c) => /gen|gs|ur|slr|emu|memu/i.test(`${c.category} ${c.classType} ${c.code}`)));

  if (looksLocal) {
    return {
      id: "emu",
      label: name.includes("memu") ? "MEMU Local" : name.includes("demu") ? "DEMU Local" : "EMU Local",
      badgeCls: "bg-cyan-500/15 border-cyan-400/40 text-cyan-300",
      locoLabel: "EMU",
      isEMU: true,
      isLocal: true,
      band: "#0284c7",
      band2: "#1e3a8a",
      accent: "#facc15",
      headerText: "25kV AC Suburban • EMU / MEMU Commuter Rake",
    };
  }

  return {
    id: "express",
    label: "LHB / Express",
    badgeCls: "bg-amber-500/15 border-amber-400/40 text-amber-300",
    locoLabel: "WAP-7",
    band: null, // uses class-coded livery so 1A/2A/3A/SL/PC/EOG stand out clearly!
    band2: null,
    accent: "#fbbf24",
    headerText: "Overhead Catenary 25kV AC • Express / WAP-7",
  };
}

/** Accent livery color palettes per coach class */
const CLASS_LIVERY = {
  loco: { band: "#dc2626", band2: "#991b1b", accent: "#f59e0b", glow: "#fbbf24", winTint: "#38bdf8" },
  "1a": { band: "#be123c", band2: "#881337", accent: "#fda4af", glow: "#fb7185", winTint: "#fde68a" },
  "2a": { band: "#0369a1", band2: "#075985", accent: "#7dd3fc", glow: "#38bdf8", winTint: "#fef08a" },
  "3a": { band: "#0e7490", band2: "#155e75", accent: "#67e8f9", glow: "#22d3ee", winTint: "#fef08a" },
  "3e": { band: "#4338ca", band2: "#3730a3", accent: "#a5b4fc", glow: "#818cf8", winTint: "#fef08a" },
  ec: { band: "#a21caf", band2: "#701a75", accent: "#f0abfc", glow: "#e879f9", winTint: "#fde68a" },
  cc: { band: "#0f766e", band2: "#115e59", accent: "#5eead4", glow: "#2dd4bf", winTint: "#bae6fd" },
  pantry: { band: "#c2410c", band2: "#7c2d12", accent: "#fdba74", glow: "#fb923c", winTint: "#fed7aa" },
  guard: { band: "#047857", band2: "#064e3b", accent: "#6ee7b7", glow: "#34d399", winTint: "#99f6e4" },
  "2s": { band: "#4d7c0f", band2: "#365314", accent: "#bef264", glow: "#a3e635", winTint: "#fef9c3" },
  gen: { band: "#475569", band2: "#334155", accent: "#cbd5e1", glow: "#94a3b8", winTint: "#e2e8f0" },
  sleeper: { band: "#6d28d9", band2: "#4c1d95", accent: "#c4b5fd", glow: "#a78bfa", winTint: "#fef08a" },
};

/** Detailed steel flanged wheel + axlebox (bottom = cy + 7 = 106px) */
function BogieWheel({ cx, cy = 99 }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r="7" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
      <circle cx={cx} cy={cy} r="4.6" fill="#334155" stroke="#94a3b8" strokeWidth="0.9" />
      <circle cx={cx} cy={cy} r="1.9" fill="#cbd5e1" />
    </g>
  );
}

/** 1. Vande Bharat Aerodynamic Bullet-Nose Driving Trailer Car (Front or Rear!) */
function VandeBharatCarSVG({ coach, theme, isFront, isRear, hasPanto, isSelected }) {
  const uid = `vb-${coach.position}-${coach.code}`;
  const isNose = isFront || isRear;
  const mirror = isRear; // Front faces left, Rear faces right

  return (
    <svg
      width={isNose ? "174" : "152"}
      height="112"
      viewBox={isNose ? "0 0 174 112" : "0 0 152 112"}
      fill="none"
      className="block overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-shell`} x1="0" y1="24" x2="0" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="58%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id={`${uid}-beam`} x1="20" y1="68" x2="-46" y2="68" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
        </linearGradient>
      </defs>

      <g transform={mirror ? `translate(${isNose ? 174 : 152} 0) scale(-1 1)` : undefined}>
        {/* Headlight cone on front nose */}
        {isFront && <polygon points="6,64 -46,48 -46,84 6,74" fill={`url(#${uid}-beam)`} />}

        {/* Roof Pantograph on intermediate motorized car */}
        {hasPanto && (
          <g>
            <path d="M70 24 L86 13 L66 4" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M77 24 L90 13 L73 4" stroke="#94a3b8" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="58" y="2.5" width="24" height="2.6" rx="1.3" fill="#38bdf8" />
            <circle cx="70" cy="3.8" r="3" fill="#7dd3fc" opacity="0.55" />
          </g>
        )}

        {/* Flush Aerodynamic Roof AC Fairing */}
        {isNose ? (
          <path
            d="M46 25 H168 C171 25 173 27 173 30 H42 C43 27 44 25 46 25 Z"
            fill="#94a3b8"
          />
        ) : (
          <>
            <rect x="1" y="24" width="150" height="6" rx="2" fill="#94a3b8" />
            <rect x="26" y="21.5" width="38" height="3.5" rx="1.5" fill="#64748b" />
            <rect x="88" y="21.5" width="38" height="3.5" rx="1.5" fill="#64748b" />
          </>
        )}

        {/* Main Bullet-Nose or Smooth Coach Shell */}
        {isNose ? (
          <path
            d="M6 76 C6 64 16 44 36 32 C42 28 49 27 58 27 H170 C172 27 173 29 173 32 V83 C173 86 171 88 168 88 H14 C8 88 6 83 6 76 Z"
            fill={`url(#${uid}-shell)`}
            stroke={isSelected ? "#38bdf8" : "#94a3b8"}
            strokeWidth={isSelected ? "2.2" : "1"}
          />
        ) : (
          <rect
            x="1"
            y="27"
            width="150"
            height="61"
            rx="2"
            fill={`url(#${uid}-shell)`}
            stroke={isSelected ? "#38bdf8" : "#94a3b8"}
            strokeWidth={isSelected ? "2.2" : "1"}
          />
        )}

        {/* Signature Sweeping Royal Blue & Sky-Cyan Vande Bharat Aero Stripes */}
        {isNose ? (
          <>
            <path d="M9 71 C28 69 62 67 172.5 67 V75 H7.5 C7.5 73 8 72 9 71 Z" fill="#1d4ed8" />
            <path d="M12 67 C34 65 68 63 172.5 63 V66.5 H11 Z" fill="#0ea5e9" />
            <path d="M18 81 H172.5 V85 H13 Z" fill="#1e3a8a" />
            {/* Sleek Black Panoramic Cockpit Visor */}
            <path d="M22 45 C30 37 40 32 52 31 H74 V50 H20 C19 48 20 46 22 45 Z" fill="#0f172a" />
            <path d="M28 46 C34 39 42 35 50 34 H58 L46 47 Z" fill="#38bdf8" opacity="0.32" />
            {/* Continuous Black Glass Passenger Band */}
            <rect x="82" y="37" width="84" height="15" rx="2.5" fill="#0f172a" />
            {[86, 108, 130, 148].map((wx) => (
              <rect key={wx} x={wx} y="39" width="16" height="11" rx="1.5" fill="#bae6fd" opacity="0.24" />
            ))}
            {/* Aerodynamic LED Headlight / Tail DRL Strip */}
            <path
              d="M9 65 L26 60"
              stroke={isFront ? "#f0f9ff" : "#ef4444"}
              strokeWidth="3"
              strokeLinecap="round"
            />
            {isFront ? (
              <circle cx="9" cy="65" r="4" fill="#bae6fd" opacity="0.55" />
            ) : (
              <circle cx="9" cy="65" r="4" fill="#ef4444" opacity="0.55" />
            )}
          </>
        ) : (
          <>
            <rect x="1.5" y="67" width="149" height="8" fill="#1d4ed8" />
            <rect x="1.5" y="63" width="149" height="3.5" fill="#0ea5e9" />
            <rect x="1.5" y="81" width="149" height="4" fill="#1e3a8a" />
            {/* Continuous Panoramic Tinted Window Glass Band */}
            <rect x="15" y="36" width="122" height="17" rx="2.5" fill="#0f172a" />
            {[19, 39, 59, 79, 99, 119].map((wx) => (
              <g key={wx}>
                <rect x={wx} y="38.2" width="15" height="12.6" rx="1.5" fill="#bae6fd" opacity="0.25" />
                <path d={`M${wx + 2} 50 L${wx + 5.5} 39 H${wx + 7.5} L${wx + 4} 50 Z`} fill="#ffffff" opacity="0.2" />
              </g>
            ))}
            {/* Flush Automatic Plug Doors */}
            <rect x="3" y="35" width="9" height="48" rx="1.5" fill="#cbd5e1" stroke="#64748b" strokeWidth="0.8" />
            <rect x="5" y="40" width="5" height="10" rx="1" fill="#0f172a" />
            <rect x="140" y="35" width="9" height="48" rx="1.5" fill="#cbd5e1" stroke="#64748b" strokeWidth="0.8" />
            <rect x="142" y="40" width="5" height="10" rx="1" fill="#0f172a" />
          </>
        )}

        {/* Underframe Aerodynamic Fairing Skirt */}
        <path
          d={isNose ? "M26 88 H164 V94 H32 Z" : "M38 88 H114 V94 H38 Z"}
          fill="#1e293b"
          stroke="#475569"
          strokeWidth="0.8"
        />

        {/* Bogies */}
        <g>
          <rect x={isNose ? 34 : 13} y="90.5" width="31" height="5.5" rx="2" fill="#1e293b" stroke="#475569" strokeWidth="0.8" />
          <BogieWheel cx={isNose ? 41 : 20} />
          <BogieWheel cx={isNose ? 58 : 37} />
        </g>
        <g>
          <rect x={isNose ? 128 : 108} y="90.5" width="31" height="5.5" rx="2" fill="#1e293b" stroke="#475569" strokeWidth="0.8" />
          <BogieWheel cx={isNose ? 135 : 115} />
          <BogieWheel cx={isNose ? 152 : 132} />
        </g>
      </g>

      {/* Upright Coach Code & Class Plate */}
      <text
        x={isNose ? (mirror ? 58 : 116) : 50}
        y="73.5"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="10.5"
        fontWeight="800"
        fontFamily="JetBrains Mono, monospace"
        letterSpacing="0.6"
      >
        {coach.code}
      </text>
      <rect
        x={isNose ? (mirror ? 16 : 134) : 88}
        y="65.5"
        width="32"
        height="10.5"
        rx="2"
        fill="#0f172a"
        fillOpacity="0.72"
      />
      <text
        x={isNose ? (mirror ? 32 : 150) : 104}
        y="73"
        textAnchor="middle"
        fill="#7dd3fc"
        fontSize="6.5"
        fontWeight="700"
        fontFamily="JetBrains Mono, monospace"
      >
        {coach.hasSeats ? `${coach.totalBerths}B` : theme.shortLabel}
      </text>
    </svg>
  );
}

/** 2. Suburban EMU / MEMU Commuter Car (Wide double sliding doors + yellow-chevron cab nose!) */
function EmuLocalCarSVG({ coach, theme, isFront, isRear, hasPanto, isSelected }) {
  const uid = `emu-${coach.position}-${coach.code}`;
  const isNose = isFront || isRear;
  const mirror = isRear;
  return (
    <svg
      width={isNose ? "160" : "152"}
      height="112"
      viewBox={isNose ? "0 0 160 112" : "0 0 152 112"}
      fill="none"
      className="block overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-body`} x1="0" y1="26" x2="0" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="55%" stopColor="#dbeafe" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
      </defs>

      <g transform={mirror ? `translate(${isNose ? 160 : 152} 0) scale(-1 1)` : undefined}>
        {hasPanto && (
          <g>
            <path d="M68 24 L84 13 L64 4" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="56" y="2.5" width="24" height="2.6" rx="1.3" fill="#facc15" />
            <circle cx="68" cy="3.8" r="2.8" fill="#38bdf8" opacity="0.5" />
          </g>
        )}

        {/* Roof Resistor Grid */}
        <path
          d={isNose ? "M8 29 C8 25 12 24 16 24 H154 C157 24 159 26 159 29 Z" : "M1 29 C1 26 4 24 8 24 H144 C148 24 151 26 151 29 Z"}
          fill="#64748b"
        />
        <rect x="44" y="21.5" width="54" height="3" rx="1" fill="#334155" />

        {/* Body Shell */}
        <rect
          x={isNose ? 6 : 1}
          y="29"
          width={isNose ? 153 : 150}
          height="59"
          rx={isNose ? "5" : "2"}
          fill={`url(#${uid}-body)`}
          stroke={isSelected ? "#38bdf8" : "#64748b"}
          strokeWidth={isSelected ? "2" : "1"}
        />

        {/* Classic Suburban Navy-Blue & Mustard-Yellow Livery */}
        <rect x={isNose ? 7 : 1.5} y="62" width={isNose ? 151 : 149} height="15" fill="#1e3a8a" />
        <rect x={isNose ? 7 : 1.5} y="59" width={isNose ? 151 : 149} height="3" fill="#facc15" />
        <rect x={isNose ? 7 : 1.5} y="77" width={isNose ? 151 : 149} height="4" fill="#0284c7" />

        {/* Front Yellow-Black Warning Chevron on Driving Cab */}
        {isNose && (
          <>
            <rect x="6" y="77" width="12" height="11" rx="1" fill="#facc15" />
            <path d="M6 81 L18 77 M6 85 L18 81 M10 88 L18 85" stroke="#0f172a" strokeWidth="1.6" />
            <rect x="10" y="34" width="14" height="16" rx="1.5" fill="#0f172a" stroke="#475569" strokeWidth="0.9" />
            <circle cx="8" cy="67" r="2.6" fill={isFront ? "#fef08a" : "#ef4444"} />
          </>
        )}

        {/* Wide Commuter Sliding Doors + Bars Windows */}
        {(isNose ? [34, 96] : [18, 72, 118]).map((dx) => (
          <g key={dx}>
            <rect x={dx} y="34" width="18" height="50" rx="1" fill="#cbd5e1" fillOpacity="0.6" stroke="#334155" strokeWidth="0.9" />
            <line x1={dx + 9} y1="34" x2={dx + 9} y2="84" stroke="#475569" strokeWidth="0.8" />
            <rect x={dx + 2} y="39" width="5.5" height="11" rx="0.8" fill="#0f172a" />
            <rect x={dx + 10.5} y="39" width="5.5" height="11" rx="0.8" fill="#0f172a" />
          </g>
        ))}

        {/* Wide Commuter Windows */}
        {(isNose ? [58, 76, 120, 138] : [41, 56, 95, 139]).map((wx) => (
          <rect key={wx} x={wx} y="38" width="13" height="14" rx="1.5" fill="#0f172a" stroke="#475569" strokeWidth="0.7" />
        ))}

        <rect x="44" y="88" width="60" height="6" rx="1.5" fill="#1e293b" />
        <g>
          <rect x="16" y="90.5" width="31" height="5.5" rx="1.8" fill="#1e293b" stroke="#475569" strokeWidth="0.8" />
          <BogieWheel cx={23} />
          <BogieWheel cx={40} />
        </g>
        <g>
          <rect x="108" y="90.5" width="31" height="5.5" rx="1.8" fill="#1e293b" stroke="#475569" strokeWidth="0.8" />
          <BogieWheel cx={115} />
          <BogieWheel cx={132} />
        </g>
      </g>

      <text x={isNose ? 84 : 76} y="73" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
        {coach.code} • {theme.shortLabel}
      </text>
    </svg>
  );
}

/** 3. Electric Locomotive (WAP-7 / WAP-5) colored dynamically to match train family livery! */
function ElectricLocoSVG({ coach, theme, family, facingRight, isSelected }) {
  const band = family.band || CLASS_LIVERY.loco.band;
  const band2 = family.band2 || CLASS_LIVERY.loco.band2;
  const accent = family.accent || CLASS_LIVERY.loco.accent;
  const uid = `loco-${coach.position}-${family.id}`;
  return (
    <svg
      width="184"
      height="112"
      viewBox="0 0 184 112"
      fill="none"
      className="block overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-shell`} x1="0" y1="26" x2="0" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f1f5f9" />
          <stop offset="48%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
        <linearGradient id={`${uid}-roof`} x1="0" y1="18" x2="0" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#64748b" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <linearGradient id={`${uid}-beam`} x1="36" y1="62" x2="-38" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
        </linearGradient>
      </defs>

      <g transform={facingRight ? "translate(184 0) scale(-1 1)" : undefined}>
        <polygon points="8,58 -42,40 -42,84 8,68" fill={`url(#${uid}-beam)`} />

        {/* Rear Articulated Pantograph touching overhead 25kV wire (y=4) */}
        <g>
          <path d="M126 24 L142 13 L122 4" stroke="#cbd5e1" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M133 24 L146 13 L129 4" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="114" y="2.5" width="24" height="2.6" rx="1.3" fill="#f59e0b" />
          <circle cx="126" cy="3.8" r="3" fill="#38bdf8" opacity="0.55" />
          <rect x="122" y="22" width="5" height="5" rx="1" fill="#e2e8f0" />
          <rect x="132" y="22" width="5" height="5" rx="1" fill="#e2e8f0" />
        </g>

        <g opacity="0.85">
          <path d="M56 24 L68 19 L58 17" stroke="#94a3b8" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="52" y="15.5" width="12" height="1.8" rx="0.9" fill="#94a3b8" />
        </g>

        <path d="M28 28 L46 21 H166 C171 21 174 24 174 28 Z" fill={`url(#${uid}-roof)`} />
        <rect x="74" y="20" width="40" height="4" rx="1.5" fill="#475569" />

        <path
          d="M14 50 L24 31 C26 27 31 25 38 25 H170 C174 25 176 28 176 32 V83 C176 86 173 88 169 88 H16 C11 88 8 84 8 79 V58 C8 54 11 51 14 50 Z"
          fill={`url(#${uid}-shell)`}
          stroke={isSelected ? "#fbbf24" : "#64748b"}
          strokeWidth={isSelected ? "2" : "1.1"}
        />

        {/* Dynamic Train-Family Livery Band */}
        <path d="M9 66 H175.5 V75 H9.5 C9 72 9 69 9 66 Z" fill={band} />
        <rect x="9.5" y="75" width="166" height="3" fill={band2} />
        <path d="M18 46 H175.5 V49.5 H16 Z" fill={band2} opacity="0.9" />
        <rect x="10" y="64" width="165" height="1.6" fill="#ffffff" opacity="0.86" />

        <path d="M8 77 H22 L19 92 H12 L8 84 Z" fill="#1e293b" />
        <rect x="4" y="78" width="6" height="4" rx="1" fill="#475569" />
        <path d="M11 88 L6 96 H17 L19 88 Z" fill="#334155" stroke="#0f172a" strokeWidth="0.8" />
        <path d="M8 92 H18 M7 94 H17" stroke="#f59e0b" strokeWidth="1" opacity="0.8" />
        <rect x="176" y="76" width="5" height="5" rx="1" fill="#334155" />

        <path d="M18 45 L25 32 C26.5 29.8 29 29 33 29 H41 V45 Z" fill="#0f172a" stroke="#475569" strokeWidth="0.9" />
        <path d="M22 43 L27 33 H32 L28 43 Z" fill="#38bdf8" opacity="0.32" />
        <rect x="45" y="30.5" width="15" height="13.5" rx="2" fill="#0f172a" stroke="#475569" strokeWidth="0.9" />
        <rect x="150" y="30.5" width="15" height="13.5" rx="2" fill="#0f172a" stroke="#475569" strokeWidth="0.9" />

        <rect x="63" y="31" width="10" height="53" rx="1" fill="none" stroke="#475569" strokeWidth="0.9" />
        <line x1="65" y1="53" x2="65" y2="62" stroke="#f59e0b" strokeWidth="1.2" strokeLinecap="round" />
        <rect x="137" y="31" width="10" height="53" rx="1" fill="none" stroke="#475569" strokeWidth="0.9" />
        <line x1="145" y1="53" x2="145" y2="62" stroke="#f59e0b" strokeWidth="1.2" strokeLinecap="round" />

        <rect x="82" y="33" width="46" height="11" rx="1.5" fill="#1e293b" stroke="#64748b" strokeWidth="0.8" />
        {[35.5, 38, 40.5, 43].map((y) => (
          <line key={y} x1="84" y1={y} x2="126" y2={y} stroke="#475569" strokeWidth="0.9" />
        ))}
        <rect x="82" y="52" width="19" height="10" rx="1" fill="#334155" stroke="#64748b" strokeWidth="0.7" />
        <rect x="109" y="52" width="19" height="10" rx="1" fill="#334155" stroke="#64748b" strokeWidth="0.7" />

        <rect x="7.5" y="57" width="4" height="7" rx="1.5" fill="#fef08a" />
        <circle cx="9.5" cy="60.5" r="5" fill="#fde047" opacity="0.38" />
        <circle cx="174.5" cy="60" r="2" fill="#ef4444" />

        <rect x="64" y="88" width="58" height="7" rx="2" fill="#1e293b" stroke="#475569" strokeWidth="0.9" />
        <g>
          <rect x="20" y="91" width="46" height="6" rx="2" fill="#1e293b" stroke="#475569" strokeWidth="0.8" />
          <BogieWheel cx={28} />
          <BogieWheel cx={43} />
          <BogieWheel cx={58} />
        </g>
        <g>
          <rect x="118" y="91" width="46" height="6" rx="2" fill="#1e293b" stroke="#475569" strokeWidth="0.8" />
          <BogieWheel cx={126} />
          <BogieWheel cx={141} />
          <BogieWheel cx={156} />
        </g>
      </g>

      <text
        x="92"
        y="73.5"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="8.5"
        fontWeight="800"
        fontFamily="JetBrains Mono, monospace"
        letterSpacing="1.2"
      >
        {family.locoLabel} • {coach.code}
      </text>
      <rect x={facingRight ? 128 : 26} y="53" width="30" height="9" rx="2" fill="#0f172a" fillOpacity="0.82" />
      <text
        x={facingRight ? 143 : 41}
        y="60"
        textAnchor="middle"
        fill={accent}
        fontSize="6.5"
        fontWeight="700"
        fontFamily="JetBrains Mono, monospace"
      >
        {theme.shortLabel}
      </text>
    </svg>
  );
}

/** 4. LHB Stainless Steel Passenger / VP / EOG / Pantry Coach adapted to train family livery */
function LhbCoachSVG({ coach, theme, family, isSelected, isLastCar, facingRight }) {
  const clsLiv = CLASS_LIVERY[theme.type] || CLASS_LIVERY.sleeper;
  const isParcel = coach.code?.toLowerCase().includes("vp");
  const isGuard = theme.type === "guard";
  const isAC = ["1a", "2a", "3a", "3e", "ec", "cc"].includes(theme.type);
  const isPantry = theme.type === "pantry";

  // Named trains (Rajdhani / Shatabdi / Duronto / Tejas / Garib Rath) wear uniform trainset livery on passenger cars!
  const useFamilyBand = family.band && !isParcel && !isGuard;
  const band = useFamilyBand ? family.band : clsLiv.band;
  const band2 = useFamilyBand ? family.band2 : clsLiv.band2;
  const accent = useFamilyBand ? family.accent : clsLiv.accent;
  const uid = `coach-${coach.position}-${coach.code}-${family.id}`;

  return (
    <svg
      width="152"
      height="112"
      viewBox="0 0 152 112"
      fill="none"
      className="block overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-body`} x1="0" y1="28" x2="0" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f1f5f9" />
          <stop offset="46%" stopColor="#d5dde6" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
        <linearGradient id={`${uid}-roof`} x1="0" y1="22" x2="0" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#cbd5e1" />
          <stop offset="55%" stopColor="#64748b" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
      </defs>

      {isAC ? (
        <>
          <rect x="20" y="21" width="28" height="6" rx="2" fill="#475569" stroke="#94a3b8" strokeWidth="0.6" />
          <rect x="104" y="21" width="28" height="6" rx="2" fill="#475569" stroke="#94a3b8" strokeWidth="0.6" />
          <line x1="25" y1="24" x2="43" y2="24" stroke="#cbd5e1" strokeWidth="0.8" strokeDasharray="2 2" />
          <line x1="109" y1="24" x2="127" y2="24" stroke="#cbd5e1" strokeWidth="0.8" strokeDasharray="2 2" />
        </>
      ) : !isParcel ? (
        <g fill="#475569">
          <rect x="34" y="22.5" width="7" height="4" rx="1.5" />
          <rect x="72" y="22.5" width="7" height="4" rx="1.5" />
          <rect x="110" y="22.5" width="7" height="4" rx="1.5" />
        </g>
      ) : null}

      <path d="M2 31 C2 27 6 25 11 25 H141 C146 25 150 27 150 31 Z" fill={`url(#${uid}-roof)`} />
      <line x1="2" y1="29.5" x2="150" y2="29.5" stroke="#e2e8f0" strokeOpacity="0.45" strokeWidth="0.7" />

      <rect
        x="1"
        y="31"
        width="150"
        height="57"
        rx="2.5"
        fill={`url(#${uid}-body)`}
        stroke={isSelected ? clsLiv.glow : "#64748b"}
        strokeWidth={isSelected ? "2" : "1"}
      />

      <rect x="1.5" y="61" width="149" height="17" fill={band} />
      <rect x="1.5" y="78" width="149" height="4" fill={band2} />
      <rect x="1.5" y="59.4" width="149" height="1.6" fill="#ffffff" opacity="0.88" />
      <rect x="1.5" y="31.5" width="149" height="4.5" fill={band2} opacity="0.92" />

      {!isParcel && (
        <>
          <rect x="4" y="36" width="11" height="48" rx="1" fill="#334155" fillOpacity="0.24" stroke="#475569" strokeWidth="0.8" />
          <rect x="6.5" y="40" width="6" height="11" rx="1" fill="#0f172a" stroke="#64748b" strokeWidth="0.6" />
          <line x1="13.5" y1="54" x2="13.5" y2="66" stroke="#f8fafc" strokeWidth="1" strokeLinecap="round" />

          <rect x="137" y="36" width="11" height="48" rx="1" fill="#334155" fillOpacity="0.24" stroke="#475569" strokeWidth="0.8" />
          <rect x="139.5" y="40" width="6" height="11" rx="1" fill="#0f172a" stroke="#64748b" strokeWidth="0.6" />
          <line x1="138.5" y1="54" x2="138.5" y2="66" stroke="#f8fafc" strokeWidth="1" strokeLinecap="round" />
        </>
      )}

      {isParcel ? (
        <g>
          {[39, 43, 47, 51, 55].map((y) => (
            <line key={y} x1="6" y1={y} x2="146" y2={y} stroke="#64748b" strokeOpacity="0.45" strokeWidth="0.7" />
          ))}
          <rect x="26" y="37" width="32" height="45" rx="1" fill="#334155" fillOpacity="0.32" stroke="#475569" strokeWidth="0.9" />
          <rect x="94" y="37" width="32" height="45" rx="1" fill="#334155" fillOpacity="0.32" stroke="#475569" strokeWidth="0.9" />
          <line x1="42" y1="37" x2="42" y2="82" stroke="#475569" strokeWidth="0.7" />
          <line x1="110" y1="37" x2="110" y2="82" stroke="#475569" strokeWidth="0.7" />
        </g>
      ) : isGuard ? (
        <g>
          <rect x="22" y="39" width="24" height="16" rx="1.5" fill="#1e293b" stroke="#475569" strokeWidth="0.8" />
          {[42, 45, 48, 51].map((y) => (
            <line key={y} x1="24" y1={y} x2="44" y2={y} stroke="#64748b" strokeWidth="0.9" />
          ))}
          <rect x="54" y="39" width="24" height="16" rx="1.5" fill="#1e293b" stroke="#475569" strokeWidth="0.8" />
          {[42, 45, 48, 51].map((y) => (
            <line key={y} x1="56" y1={y} x2="76" y2={y} stroke="#64748b" strokeWidth="0.9" />
          ))}
          <rect x="86" y="39" width="14" height="15" rx="2" fill="#0f172a" stroke="#64748b" strokeWidth="0.8" />
          <rect x="108" y="39" width="22" height="16" rx="1.5" fill="#1e293b" stroke="#475569" strokeWidth="0.8" />
          <rect x="111" y="42" width="16" height="9" rx="1" fill="#0f172a" />
          <rect x="113" y="43.5" width="6" height="6" rx="0.5" fill={clsLiv.winTint} opacity="0.28" />
        </g>
      ) : isPantry ? (
        <g>
          {[22, 46, 70, 94, 114].map((x) => (
            <g key={x}>
              <rect x={x} y="41" width="16" height="12" rx="1.5" fill="#0f172a" stroke="#475569" strokeWidth="0.8" />
              <rect x={x + 1.5} y="42.5" width="13" height="9" rx="1" fill={clsLiv.winTint} opacity="0.26" />
            </g>
          ))}
          <rect x="64" y="36" width="24" height="3" rx="1" fill="#475569" />
        </g>
      ) : (
        <g>
          {(theme.type === "1a" || theme.type === "2a"
            ? [21, 41, 61, 81, 101, 119]
            : [19, 35, 51, 67, 83, 99, 115]
          ).map((x, i, arr) => {
            const w = arr.length === 6 ? 15 : 12.5;
            return (
              <g key={x}>
                <rect x={x} y="39.5" width={w} height="15" rx="2" fill="#0f172a" stroke="#475569" strokeWidth="0.8" />
                <rect x={x + 1.2} y="40.8" width={w - 2.4} height="12.4" rx="1.2" fill={clsLiv.winTint} opacity="0.22" />
                <path d={`M${x + 2} 52 L${x + 5.5} 41.5 H${x + 7.5} L${x + 4} 52 Z`} fill="#ffffff" opacity="0.18" />
              </g>
            );
          })}
        </g>
      )}

      {isLastCar && (
        <g transform={facingRight ? "translate(-146 0)" : undefined}>
          <circle cx="149.5" cy="69" r="3" fill="#ef4444" />
          <circle cx="149.5" cy="69" r="6" fill="#ef4444" opacity="0.32" />
        </g>
      )}

      <text
        x="48"
        y="73.2"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="11.5"
        fontWeight="800"
        fontFamily="JetBrains Mono, monospace"
        letterSpacing="0.5"
      >
        {coach.code}
      </text>
      <rect x="82" y="64" width="44" height="11.5" rx="2.5" fill="#0f172a" fillOpacity="0.68" stroke={accent} strokeOpacity="0.6" strokeWidth="0.7" />
      <text
        x="104"
        y="72"
        textAnchor="middle"
        fill="#f8fafc"
        fontSize="6.8"
        fontWeight="700"
        fontFamily="JetBrains Mono, monospace"
      >
        {coach.hasSeats ? `${theme.shortLabel}•${coach.totalBerths}` : theme.shortLabel}
      </text>

      <rect x="48" y="88" width="56" height="6.5" rx="1.5" fill="#1e293b" stroke="#475569" strokeWidth="0.8" />
      <g>
        <rect x="13" y="90.5" width="31" height="5.5" rx="1.8" fill="#1e293b" stroke="#475569" strokeWidth="0.8" />
        <rect x="26" y="88" width="5" height="3.5" rx="1" fill="#64748b" />
        <BogieWheel cx={20} />
        <BogieWheel cx={37} />
      </g>
      <g>
        <rect x="108" y="90.5" width="31" height="5.5" rx="1.8" fill="#1e293b" stroke="#475569" strokeWidth="0.8" />
        <rect x="121" y="88" width="5" height="3.5" rx="1" fill="#64748b" />
        <BogieWheel cx={115} />
        <BogieWheel cx={132} />
      </g>
    </svg>
  );
}

/**
 * Multi-Livery Realistic Indian Railways Rake & Platform Viewer.
 * Automatically switches silhouettes & liveries for:
 * Vande Bharat EMU, Rajdhani, Shatabdi, Duronto, Tejas, Humsafar,
 * Garib Rath, Amrit Bharat, EMU/MEMU Local, and standard Express/LHB!
 */
export default function TrainRakeViewer({
  coaches = [],
  blueprints = {},
  selectedCoach,
  onSelectCoach,
  platformNumber,
  stationName,
  reversal = false,
  trainName = "",
  accent = "amber",
}) {
  const scrollRef = useRef(null);
  const coachRefs = useRef({});
  const [coachFilter, setCoachFilter] = useState("");
  const [reversedView, setReversedView] = useState(false);

  const family = useMemo(
    () => detectTrainFamily(trainName, coaches),
    [trainName, coaches]
  );

  // For EMU/Vande Bharat trainsets, strip separate fake locomotive units if API returns one — no wait, keep exact API positions so #1..#N stays 100% accurate!
  const displayedCoaches = reversedView ? [...coaches].reverse() : coaches;

  const scrollByAmount = (dir) => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({
      left: dir === "left" ? -420 : 420,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    if (!selectedCoach) return;
    const key = `${selectedCoach.position}-${selectedCoach.code}`;
    const el = coachRefs.current[key];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [selectedCoach]);

  const selectedTheme = selectedCoach ? getCoachTheme(selectedCoach) : null;
  const SelectedIcon = selectedTheme?.icon;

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
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg font-extrabold text-white tracking-tight">
                {platformNumber ? "Platform Halt Position" : "Visual Train Rake"}
              </h3>
              <span className={`font-mono text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${family.badgeCls}`}>
                {family.label}
              </span>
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

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex items-center bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-1.5">
              <FaSearch className="w-3 h-3 text-slate-500 mr-2 shrink-0" />
              <input
                type="text"
                value={coachFilter}
                onChange={(e) => setCoachFilter(e.target.value)}
                placeholder="Find coach (e.g. B4, C1)"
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
                onClick={() => onSelectCoach?.(c)}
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

        {/* Platform Strip */}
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
          <span className="text-slate-500 hidden sm:inline">{family.headerText}</span>
          <span className="text-emerald-400">
            {reversedView ? "ENGINE / FRONT ▶" : "REAR / GUARD END ▶"}
          </span>
        </div>

        {/* Realistic Twilight Railway Track Stage */}
        <div className="rp-keep-dark relative rounded-2xl bg-gradient-to-b from-[#172336] via-[#0f172a] to-[#0a0f1d] border border-slate-700/80 shadow-inner overflow-hidden">
          <div
            className="absolute inset-x-0 top-0 bottom-8 pointer-events-none opacity-25"
            style={{
              backgroundImage:
                "repeating-linear-gradient(90deg, transparent 0, transparent 210px, #64748b 210px, #64748b 214px)",
            }}
          />

          <div
            ref={scrollRef}
            className="rp-keep-dark relative z-10 overflow-x-auto overflow-y-hidden custom-scrollbar select-none"
          >
            <div className="relative inline-flex items-end min-w-full pt-[44px] pb-[34px] px-8">
              {/* Overhead 25kV Messenger + Contact Wire (exact y=4 of pantograph!) */}
              <div className="pointer-events-none absolute left-0 right-0 bottom-[154px] h-px bg-slate-500/45" />
              <div className="pointer-events-none absolute left-0 right-0 bottom-[142px] h-[1.5px] bg-amber-200/35" />

              {/* Track Ballast + Concrete Sleepers + Twin Steel Rails (exact y=106 wheel bottom!) */}
              <div className="pointer-events-none absolute left-0 right-0 bottom-0 h-[40px] bg-gradient-to-b from-[#1e293b] via-[#111827] to-[#090d16]">
                <div className="w-full h-[2.5px] bg-gradient-to-b from-slate-200 via-slate-400 to-slate-600 shadow-[0_1px_4px_rgba(0,0,0,0.6)]" />
                <div className="w-full h-[11px] rail-track-sleepers opacity-90" />
                <div className="w-full h-[1px] bg-slate-700/70" />
              </div>

              {displayedCoaches.map((coach, idx) => {
                const theme = getCoachTheme(coach);
                const isLoco = theme.type === "loco";
                const isFirstCar = idx === 0;
                const isLastIdx = idx === displayedCoaches.length - 1;
                const isSelected =
                  selectedCoach?.position === coach.position &&
                  selectedCoach?.code === coach.code;
                const isMatch =
                  !coachFilter.trim() ||
                  `${coach.code} ${coach.classType || ""}`
                    .toLowerCase()
                    .includes(coachFilter.toLowerCase().trim());
                const key = `${coach.position}-${coach.code}`;
                const liv = CLASS_LIVERY[theme.type] || CLASS_LIVERY.sleeper;
                const hasEmuPanto = family.isEMU && !isFirstCar && !isLastIdx && idx % 4 === 1;

                return (
                  <div
                    key={`${key}-${idx}`}
                    ref={(el) => {
                      coachRefs.current[key] = el;
                    }}
                    className={`flex items-end shrink-0 transition-opacity duration-200 ${
                      isMatch ? "opacity-100" : "opacity-25"
                    }`}
                  >
                    {/* Gangway Connector (sealed flush aero bellows on Vande Bharat!) */}
                    {idx > 0 && (
                      <div className="relative flex flex-col items-center justify-end w-[10px] h-[112px] shrink-0 pointer-events-none">
                        <div
                          className={`w-[10px] ${
                            family.isVandeBharat ? "h-[56px] mb-[26px]" : "h-[44px] mb-[29px]"
                          } bg-[#0b0f19] border-y border-slate-700/90 flex flex-col justify-evenly`}
                        >
                          <div className="h-px bg-slate-700/60" />
                          <div className="h-px bg-slate-700/60" />
                          <div className="h-px bg-slate-700/60" />
                          <div className="h-px bg-slate-700/60" />
                        </div>
                        <div className="absolute bottom-[23px] w-[14px] h-[3.5px] bg-slate-500 rounded-full" />
                      </div>
                    )}

                    <div className="relative flex flex-col items-center">
                      {isSelected && (
                        <motion.div
                          layoutId="activeCoachTag"
                          transition={{ type: "spring", stiffness: 420, damping: 28 }}
                          className="absolute -top-8 flex flex-col items-center pointer-events-none z-20"
                        >
                          <span
                            className={`rp-keep-white text-[9px] font-mono font-extrabold px-2.5 py-0.5 rounded-full border whitespace-nowrap shadow-lg ${theme.badge}`}
                          >
                            {coach.code} • #{coach.position}
                          </span>
                          <div
                            className="w-1.5 h-1.5 rotate-45 -mt-0.5 border-r border-b bg-slate-900"
                            style={{ borderColor: liv.glow }}
                          />
                        </motion.div>
                      )}

                      {isSelected && (
                        <div
                          className="pointer-events-none absolute -bottom-1 left-2 right-2 h-3 rounded-full blur-md opacity-70"
                          style={{ backgroundColor: family.isVandeBharat ? "#38bdf8" : liv.glow }}
                        />
                      )}

                      <motion.button
                        type="button"
                        onClick={() => onSelectCoach?.(coach)}
                        whileHover={{ y: -3 }}
                        whileTap={{ scale: 0.985 }}
                        transition={{ type: "spring", stiffness: 380, damping: 24 }}
                        aria-label={`Inspect coach ${coach.code}, position ${coach.position}`}
                        className="relative block leading-none cursor-pointer focus:outline-none p-0 m-0 bg-transparent border-0"
                      >
                        {family.isVandeBharat ? (
                          <VandeBharatCarSVG
                            coach={coach}
                            theme={theme}
                            isFront={isFirstCar}
                            isRear={isLastIdx}
                            hasPanto={hasEmuPanto}
                            isSelected={isSelected}
                          />
                        ) : family.isLocal ? (
                          <EmuLocalCarSVG
                            coach={coach}
                            theme={theme}
                            isFront={isFirstCar}
                            isRear={isLastIdx}
                            hasPanto={hasEmuPanto}
                            isSelected={isSelected}
                          />
                        ) : isLoco ? (
                          <ElectricLocoSVG
                            coach={coach}
                            theme={theme}
                            family={family}
                            facingRight={reversedView}
                            isSelected={isSelected}
                          />
                        ) : (
                          <LhbCoachSVG
                            coach={coach}
                            theme={theme}
                            family={family}
                            isSelected={isSelected}
                            isLastCar={reversedView ? isFirstCar : isLastIdx}
                            facingRight={reversedView}
                          />
                        )}
                      </motion.button>

                      <span
                        className={`rp-keep-white absolute -bottom-[24px] left-1/2 -translate-x-1/2 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded whitespace-nowrap ${
                          isSelected ? "bg-white/15 text-white" : "text-slate-400"
                        }`}
                      >
                        #{coach.position}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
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
