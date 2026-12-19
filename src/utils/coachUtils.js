import {
  FaBolt,
  FaCrown,
  FaBed,
  FaUtensils,
  FaShieldAlt,
  FaCouch,
  FaChair,
  FaUsers,
  FaBox,
} from "react-icons/fa";

/**
 * Accurate Indian Railways coach styling & metadata mapping.
 * Covers LOCO, 1A, 2A, 3A, 3E, CC, EC, EA, SL, 2S, GS/UR, PC, EOG/SLRD/LPR/VP.
 */
export function getCoachTheme(coach) {
  const cat = String(coach?.category || "").toLowerCase();
  const cls = String(coach?.classType || "").toLowerCase();
  const code = String(coach?.code || "").toLowerCase();

  if (
    cat.includes("loco") ||
    cls.includes("loco") ||
    code === "eng" ||
    code.startsWith("loco")
  ) {
    return {
      type: "loco",
      shortLabel: "LOCO",
      fullName: "Electric Locomotive",
      icon: FaBolt,
      accent: "text-amber-400",
      roof: "bg-amber-500",
      stripe: "bg-amber-400/90",
      bodyBg: "from-slate-800 via-slate-900 to-slate-950",
      tint: "bg-amber-500/12",
      border: "border-amber-500/40",
      selectedRing: "ring-2 ring-amber-400 border-amber-400 shadow-[0_0_24px_rgba(245,158,11,0.45)]",
      badge: "bg-amber-500/15 text-amber-300 border-amber-500/35",
      chip: "bg-amber-500/15 text-amber-300 border-amber-500/35 hover:bg-amber-500/25",
      desc: "High-power WAP-7 / WAP-5 electric traction unit",
      acType: "Driver Cab Only",
      luggage: "Crew Restricted",
      doors: "2 Side Cab Doors",
      amenities: "Pantograph, Traction Motor, Signaling Radar",
    };
  }

  if (cat === "1a" || cls === "1a" || /^h\d*$/.test(code) || code.startsWith("ha")) {
    return {
      type: "1a",
      shortLabel: "1A",
      fullName: "AC First Class (1A)",
      icon: FaCrown,
      accent: "text-rose-400",
      roof: "bg-rose-500",
      stripe: "bg-rose-400/90",
      bodyBg: "from-rose-950/90 via-slate-900 to-slate-950",
      tint: "bg-rose-500/12",
      border: "border-rose-500/40",
      selectedRing: "ring-2 ring-rose-400 border-rose-400 shadow-[0_0_24px_rgba(244,63,94,0.45)]",
      badge: "bg-rose-500/15 text-rose-300 border-rose-500/35",
      chip: "bg-rose-500/15 text-rose-300 border-rose-500/35 hover:bg-rose-500/25",
      desc: "Private lockable 2-berth Coupes & 4-berth Cabins",
      acType: "Climate Controlled AC",
      luggage: "70 kg free allowance",
      doors: "4 Sealed Automatic Doors",
      amenities: "Bedding, Individual Vents, Shower Washroom",
    };
  }

  if (cat === "2a" || cls === "2a" || /^a\d*$/.test(code) || code.startsWith("ab")) {
    return {
      type: "2a",
      shortLabel: "2A",
      fullName: "AC 2-Tier Sleeper (2A)",
      icon: FaBed,
      accent: "text-sky-400",
      roof: "bg-sky-500",
      stripe: "bg-sky-400/90",
      bodyBg: "from-sky-950/90 via-slate-900 to-slate-950",
      tint: "bg-sky-500/12",
      border: "border-sky-500/40",
      selectedRing: "ring-2 ring-sky-400 border-sky-400 shadow-[0_0_24px_rgba(56,189,248,0.45)]",
      badge: "bg-sky-500/15 text-sky-300 border-sky-500/35",
      chip: "bg-sky-500/15 text-sky-300 border-sky-500/35 hover:bg-sky-500/25",
      desc: "Spacious 2-tier AC berths with privacy curtains",
      acType: "Central AC",
      luggage: "50 kg free allowance",
      doors: "4 Vestibule Doors",
      amenities: "Bedroll, Reading Lamps, Bay Sockets",
    };
  }

  if (cat === "3e" || cls === "3e" || /^m\d+$/.test(code)) {
    return {
      type: "3e",
      shortLabel: "3E",
      fullName: "AC 3-Tier Economy (3E)",
      icon: FaBed,
      accent: "text-indigo-400",
      roof: "bg-indigo-500",
      stripe: "bg-indigo-400/90",
      bodyBg: "from-indigo-950/90 via-slate-900 to-slate-950",
      tint: "bg-indigo-500/12",
      border: "border-indigo-500/40",
      selectedRing: "ring-2 ring-indigo-400 border-indigo-400 shadow-[0_0_24px_rgba(99,102,241,0.45)]",
      badge: "bg-indigo-500/15 text-indigo-300 border-indigo-500/35",
      chip: "bg-indigo-500/15 text-indigo-300 border-indigo-500/35 hover:bg-indigo-500/25",
      desc: "Modern LHB high-capacity 3-tier AC Economy coach",
      acType: "Individual AC Vents",
      luggage: "40 kg free allowance",
      doors: "4 Vestibule Doors",
      amenities: "USB Ports, Bottle Holders, Night Lights",
    };
  }

  if (cat === "3a" || cls === "3a" || /^b\d*$/.test(code)) {
    return {
      type: "3a",
      shortLabel: "3A",
      fullName: "AC 3-Tier Sleeper (3A)",
      icon: FaBed,
      accent: "text-cyan-400",
      roof: "bg-cyan-500",
      stripe: "bg-cyan-400/90",
      bodyBg: "from-cyan-950/90 via-slate-900 to-slate-950",
      tint: "bg-cyan-500/12",
      border: "border-cyan-500/40",
      selectedRing: "ring-2 ring-cyan-400 border-cyan-400 shadow-[0_0_24px_rgba(6,182,212,0.45)]",
      badge: "bg-cyan-500/15 text-cyan-300 border-cyan-500/35",
      chip: "bg-cyan-500/15 text-cyan-300 border-cyan-500/35 hover:bg-cyan-500/25",
      desc: "Standard 3-tier AC 8-berth open bay sleeper",
      acType: "Central AC",
      luggage: "40 kg free allowance",
      doors: "4 Vestibule Doors",
      amenities: "Bedroll, Shared Charging Points",
    };
  }

  if (
    cat === "ec" ||
    cls === "ec" ||
    cat === "ea" ||
    cls === "ea" ||
    /^e\d+$/.test(code) ||
    code.startsWith("ec")
  ) {
    return {
      type: "ec",
      shortLabel: "EC",
      fullName: "Executive Chair Car (EC)",
      icon: FaCrown,
      accent: "text-fuchsia-400",
      roof: "bg-fuchsia-500",
      stripe: "bg-fuchsia-400/90",
      bodyBg: "from-fuchsia-950/90 via-slate-900 to-slate-950",
      tint: "bg-fuchsia-500/12",
      border: "border-fuchsia-500/40",
      selectedRing: "ring-2 ring-fuchsia-400 border-fuchsia-400 shadow-[0_0_24px_rgba(217,70,239,0.45)]",
      badge: "bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/35",
      chip: "bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/35 hover:bg-fuchsia-500/25",
      desc: "Wide 2×2 reclining executive AC seating",
      acType: "Central AC",
      luggage: "40 kg free allowance",
      doors: "4 Automatic Doors",
      amenities: "Tray Tables, Footrest, Onboard Dining",
    };
  }

  if (cat === "cc" || cls === "cc" || /^c\d+$/.test(code)) {
    return {
      type: "cc",
      shortLabel: "CC",
      fullName: "AC Chair Car (CC)",
      icon: FaChair,
      accent: "text-teal-400",
      roof: "bg-teal-500",
      stripe: "bg-teal-400/90",
      bodyBg: "from-teal-950/90 via-slate-900 to-slate-950",
      tint: "bg-teal-500/12",
      border: "border-teal-500/40",
      selectedRing: "ring-2 ring-teal-400 border-teal-400 shadow-[0_0_24px_rgba(20,184,166,0.45)]",
      badge: "bg-teal-500/15 text-teal-300 border-teal-500/35",
      chip: "bg-teal-500/15 text-teal-300 border-teal-500/35 hover:bg-teal-500/25",
      desc: "Air-conditioned 3×2 daytime chair seating",
      acType: "Central AC",
      luggage: "40 kg free allowance",
      doors: "4 Vestibule Doors",
      amenities: "Reclining Seats, Fold Tables, Overhead Racks",
    };
  }

  if (cat.includes("pc") || cls.includes("pc") || code === "pc") {
    return {
      type: "pantry",
      shortLabel: "PC",
      fullName: "Pantry / Buffet Car",
      icon: FaUtensils,
      accent: "text-orange-400",
      roof: "bg-orange-500",
      stripe: "bg-orange-400/90",
      bodyBg: "from-orange-950/90 via-slate-900 to-slate-950",
      tint: "bg-orange-500/12",
      border: "border-orange-500/40",
      selectedRing: "ring-2 ring-orange-400 border-orange-400 shadow-[0_0_24px_rgba(249,115,22,0.45)]",
      badge: "bg-orange-500/15 text-orange-300 border-orange-500/35",
      chip: "bg-orange-500/15 text-orange-300 border-orange-500/35 hover:bg-orange-500/25",
      desc: "Onboard catering, hot meal prep & cold storage car",
      acType: "Kitchen Ventilated",
      luggage: "Catering Supplies Only",
      doors: "4 Service Doors",
      amenities: "Meal Prep, Hot Cases, Pantry Crew",
    };
  }

  if (
    cat.includes("slrd") ||
    cat.includes("eog") ||
    cat.includes("dlr") ||
    code.includes("eog") ||
    code.includes("lpr") ||
    code.includes("slr") ||
    code.includes("vp")
  ) {
    const isParcel = code.includes("vp");
    return {
      type: "guard",
      shortLabel: isParcel ? "VP" : cls.toUpperCase() || "EOG",
      fullName: isParcel
        ? "Parcel Van (VP)"
        : coach?.className || "Generator & Guard Van",
      icon: isParcel ? FaBox : FaShieldAlt,
      accent: "text-emerald-400",
      roof: "bg-emerald-500",
      stripe: "bg-emerald-400/90",
      bodyBg: "from-emerald-950/90 via-slate-900 to-slate-950",
      tint: "bg-emerald-500/12",
      border: "border-emerald-500/40",
      selectedRing: "ring-2 ring-emerald-400 border-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.45)]",
      badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
      chip: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35 hover:bg-emerald-500/25",
      desc: isParcel
        ? "High-capacity booked luggage & parcel van"
        : "End-on power generator, brake & guard compartment",
      acType: "Equipment Ventilated",
      luggage: "Booked Cargo / Guard Gear",
      doors: "2 Cargo Rolling Doors",
      amenities: "Power Supply / Safety Brake System",
    };
  }

  if (cat === "2s" || cls === "2s" || /^d\d+$/.test(code)) {
    return {
      type: "2s",
      shortLabel: "2S",
      fullName: "Second Sitting (2S)",
      icon: FaChair,
      accent: "text-lime-400",
      roof: "bg-lime-500",
      stripe: "bg-lime-400/90",
      bodyBg: "from-lime-950/80 via-slate-900 to-slate-950",
      tint: "bg-lime-500/12",
      border: "border-lime-500/40",
      selectedRing: "ring-2 ring-lime-400 border-lime-400 shadow-[0_0_24px_rgba(132,204,22,0.4)]",
      badge: "bg-lime-500/15 text-lime-300 border-lime-500/35",
      chip: "bg-lime-500/15 text-lime-300 border-lime-500/35 hover:bg-lime-500/25",
      desc: "Reserved non-AC cushioned daytime seating",
      acType: "Non-AC Ventilated",
      luggage: "35 kg free allowance",
      doors: "4 Manual Doors",
      amenities: "Open Windows, Overhead Luggage Racks",
    };
  }

  if (cat === "gen" || cat === "gs" || cls === "ur" || code.startsWith("gs") || code.startsWith("gn")) {
    return {
      type: "gen",
      shortLabel: "GEN",
      fullName: "General / Unreserved (GS)",
      icon: FaUsers,
      accent: "text-slate-300",
      roof: "bg-slate-400",
      stripe: "bg-slate-400/90",
      bodyBg: "from-slate-800 via-slate-900 to-slate-950",
      tint: "bg-slate-500/15",
      border: "border-slate-500/45",
      selectedRing: "ring-2 ring-slate-300 border-slate-300 shadow-[0_0_20px_rgba(148,163,184,0.35)]",
      badge: "bg-slate-500/20 text-slate-200 border-slate-500/40",
      chip: "bg-slate-500/15 text-slate-200 border-slate-500/35 hover:bg-slate-500/25",
      desc: "Unreserved general passenger seating coach",
      acType: "Non-AC Ventilated",
      luggage: "35 kg free allowance",
      doors: "4 Wide Entry Doors",
      amenities: "First-come seating, Overhead Racks",
    };
  }

  return {
    type: "sleeper",
    shortLabel: cls.toUpperCase() || "SL",
    fullName: coach?.className || "Sleeper Class (SL)",
    icon: FaCouch,
    accent: "text-violet-400",
    roof: "bg-violet-500",
    stripe: "bg-violet-400/90",
    bodyBg: "from-violet-950/90 via-slate-900 to-slate-950",
    tint: "bg-violet-500/12",
    border: "border-violet-500/40",
    selectedRing: "ring-2 ring-violet-400 border-violet-400 shadow-[0_0_24px_rgba(167,139,250,0.45)]",
    badge: "bg-violet-500/15 text-violet-300 border-violet-500/35",
    chip: "bg-violet-500/15 text-violet-300 border-violet-500/35 hover:bg-violet-500/25",
    desc: "Non-AC 3-tier open-window sleeper coach",
    acType: "Non-AC (Open Window)",
    luggage: "40 kg free allowance",
    doors: "4 Manual Doors",
    amenities: "Ceiling Fans, Shared Sockets, Racks",
  };
}

/**
 * Simple helper to style a coach code chip string like "B1", "A2", "ENG", "PC"
 */
export function getCoachCodeStyle(code = "") {
  const dummy = { code: String(code).trim(), category: "", classType: "" };
  return getCoachTheme(dummy);
}
