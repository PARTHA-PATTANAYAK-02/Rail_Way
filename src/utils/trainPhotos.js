/**
 * Central mapping of all 26 RailRadar train categories to local photos
 * inside `public/categories/` and `public/trains/`.
 * Exact filenames (including casing & extensions) are preserved so builds
 * work identically on Windows and Linux.
 */
export const CATEGORY_PHOTO_MAP = {
  "Mumbai Suburban EMU": "/categories/mumbai-suburban-emu.jpg",
  "Mail/Express": "/categories/mail-express.jpg",
  Suburban: "/categories/Suburban.webp",
  MEMU: "/categories/memu.jpg",
  "Superfast Express": "/trains/gitanjali.jpg",
  Passenger: "/categories/passenger.jpg",
  EMU: "/categories/emu.jpg",
  DEMU: "/categories/dmu.png",
  "Train on Demand": "/categories/train-on-demand.jpg",
  "Vande Bharat Express": "/trains/vande-bharat.jpg",
  "AC Suburban EMU": "/categories/ac-suburban-emu.jpg",
  "Amrit Bharat Express": "/categories/amrit-bharat-express.jpg",
  "Humsafar Express": "/categories/humsafar-express.jpg",
  "Jan Shatabdi Express": "/categories/jan-shatabdi-express.webp",
  "Garib Rath Express": "/categories/garib-rath-express.jpg",
  "Rajdhani Express": "/trains/rajdhani.jpg",
  "Shatabdi Express": "/trains/shatabdi.jpg",
  "Duronto Express": "/trains/duronto.jpg",
  "Tourist Train": "/categories/tourist-train.jpg",
  "Mainline Electric Multiple Unit": "/categories/mainline-emu.jpg",
  "Parcel Express": "/categories/parcel-express.webp",
  "Matheran Hill Railway": "/categories/matheran-hill-railway.jpg",
  DMU: "/categories/dmu.jpg",
  "Tejas Express": "/categories/tejas-express.avif",
  "Hill Train": "/categories/hill-train.jpg",
  "Namo Bharat Rapid Rail": "/categories/namo-bharat-rapid-rail.jpg",
};

export function getCategoryPhoto(typeName = "") {
  if (!typeName) return CATEGORY_PHOTO_MAP["Superfast Express"];
  if (CATEGORY_PHOTO_MAP[typeName]) return CATEGORY_PHOTO_MAP[typeName];

  const lower = String(typeName).toLowerCase();
  const exactKey = Object.keys(CATEGORY_PHOTO_MAP).find(
    (k) => k.toLowerCase() === lower
  );
  if (exactKey) return CATEGORY_PHOTO_MAP[exactKey];

  if (lower.includes("vande bharat")) return CATEGORY_PHOTO_MAP["Vande Bharat Express"];
  if (lower.includes("namo bharat")) return CATEGORY_PHOTO_MAP["Namo Bharat Rapid Rail"];
  if (lower.includes("amrit bharat")) return CATEGORY_PHOTO_MAP["Amrit Bharat Express"];
  if (lower.includes("rajdhani")) return CATEGORY_PHOTO_MAP["Rajdhani Express"];
  if (lower.includes("jan shatabdi")) return CATEGORY_PHOTO_MAP["Jan Shatabdi Express"];
  if (lower.includes("shatabdi")) return CATEGORY_PHOTO_MAP["Shatabdi Express"];
  if (lower.includes("duronto")) return CATEGORY_PHOTO_MAP["Duronto Express"];
  if (lower.includes("tejas")) return CATEGORY_PHOTO_MAP["Tejas Express"];
  if (lower.includes("humsafar")) return CATEGORY_PHOTO_MAP["Humsafar Express"];
  if (lower.includes("garib rath")) return CATEGORY_PHOTO_MAP["Garib Rath Express"];
  if (lower.includes("matheran")) return CATEGORY_PHOTO_MAP["Matheran Hill Railway"];
  if (lower.includes("hill")) return CATEGORY_PHOTO_MAP["Hill Train"];
  if (lower.includes("mainline electric")) return CATEGORY_PHOTO_MAP["Mainline Electric Multiple Unit"];
  if (lower.includes("memu")) return CATEGORY_PHOTO_MAP.MEMU;
  if (lower.includes("demu")) return CATEGORY_PHOTO_MAP.DEMU;
  if (lower.includes("dmu")) return CATEGORY_PHOTO_MAP.DMU;
  if (lower.includes("ac suburban")) return CATEGORY_PHOTO_MAP["AC Suburban EMU"];
  if (lower.includes("mumbai")) return CATEGORY_PHOTO_MAP["Mumbai Suburban EMU"];
  if (lower.includes("suburban")) return CATEGORY_PHOTO_MAP.Suburban;
  if (lower.includes("emu")) return CATEGORY_PHOTO_MAP.EMU;
  if (lower.includes("parcel")) return CATEGORY_PHOTO_MAP["Parcel Express"];
  if (lower.includes("tourist")) return CATEGORY_PHOTO_MAP["Tourist Train"];
  if (lower.includes("passenger")) return CATEGORY_PHOTO_MAP.Passenger;
  if (lower.includes("superfast")) return CATEGORY_PHOTO_MAP["Superfast Express"];
  return CATEGORY_PHOTO_MAP["Mail/Express"];
}

/**
 * Snapshot of the 26 Indian Railways categories & counts captured live from
 * RailRadar `/lookup/trains/types`. Used only as a read-only fallback when the
 * live API quota is temporarily exhausted (HTTP 429) or unreachable.
 */
export const FALLBACK_TRAIN_TYPES = [
  { type: "Mumbai Suburban EMU", count: 2973 },
  { type: "Mail/Express", count: 2054 },
  { type: "Suburban", count: 1757 },
  { type: "MEMU", count: 1493 },
  { type: "Superfast Express", count: 1313 },
  { type: "Passenger", count: 1203 },
  { type: "EMU", count: 770 },
  { type: "DEMU", count: 595 },
  { type: "Train on Demand", count: 324 },
  { type: "Vande Bharat Express", count: 177 },
  { type: "AC Suburban EMU", count: 147 },
  { type: "Amrit Bharat Express", count: 90 },
  { type: "Humsafar Express", count: 85 },
  { type: "Jan Shatabdi Express", count: 68 },
  { type: "Garib Rath Express", count: 68 },
  { type: "Rajdhani Express", count: 57 },
  { type: "Shatabdi Express", count: 51 },
  { type: "Duronto Express", count: 48 },
  { type: "Tourist Train", count: 32 },
  { type: "Mainline Electric Multiple Unit", count: 31 },
  { type: "Parcel Express", count: 24 },
  { type: "Matheran Hill Railway", count: 20 },
  { type: "DMU", count: 18 },
  { type: "Tejas Express", count: 8 },
  { type: "Hill Train", count: 5 },
  { type: "Namo Bharat Rapid Rail", count: 4 },
];
