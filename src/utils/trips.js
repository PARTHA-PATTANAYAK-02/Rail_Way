/**
 * LocalStorage-backed store for Saved Trips, boarding countdowns,
 * reminder notes, and class-wise Indian Railways packing checklists.
 */

const TRIPS_KEY = "railo_trips_v1";

export const TRAVEL_CLASSES = [
  { code: "1A", label: "First AC (1A)" },
  { code: "2A", label: "AC 2-Tier (2A)" },
  { code: "3A", label: "AC 3-Tier (3A)" },
  { code: "3E", label: "AC 3 Economy (3E)" },
  { code: "SL", label: "Sleeper (SL)" },
  { code: "CC", label: "AC Chair Car (CC)" },
  { code: "EC", label: "Exec. Chair Car (EC)" },
  { code: "2S", label: "Second Sitting (2S)" },
];

const COMMON_PACKING = [
  "Original Govt. Photo ID (Aadhaar / PAN / Voter / DL)",
  "Ticket / PNR screenshot saved offline",
  "Phone charger + Power bank",
  "Reusable water bottle & dry snacks",
  "Earphones / earplugs",
  "Hand sanitizer & tissues / wet wipes",
  "Basic medicines (motion sickness, headache, ORS)",
];

const CLASS_SPECIFIC_PACKING = {
  "1A": [
    "Light loungewear (bedding, towels & slippers usually provided)",
    "Laptop / work pouch (dedicated cabin power sockets)",
    "Minimal padlock for private door peace of mind",
  ],
  "2A": [
    "Light jacket / hoodie (AC gets cold overnight)",
    "Eye mask for curtained bay light",
    "Small toiletry pouch (bedroll provided by IR)",
  ],
  "3A": [
    "Light shawl / warm hoodie (overnight AC is chilly)",
    "Eye mask & small neck pillow",
    "Slip-on sandals for restroom trips",
    "Zip-lock bag for phone/wallet near side window",
  ],
  "3E": [
    "Light hoodie / blanket liner (extra cold vents)",
    "Compact backpack (slightly tighter luggage space)",
    "Slip-on sandals & eye mask",
  ],
  SL: [
    "Personal bedsheet / travel blanket & air pillow",
    "Cable chain + padlock for luggage under berth",
    "Mosquito repellent roll-on / cream",
    "Extra power bank (charging sockets are shared)",
    "Mask / scarf for dust near open windows",
  ],
  CC: [
    "Light shrug / scarf (overhead AC vents blow directly)",
    "Neck pillow & sunglasses for day travel",
    "Compact snack box / chewing gum",
  ],
  EC: [
    "Light jacket for strong AC cooling",
    "Laptop / tablet (ample legroom & sockets)",
    "Headphones for quiet daytime ride",
  ],
  "2S": [
    "Compact backpack that fits overhead rack",
    "Small towel, sunglasses & water bottle",
    "Cable lock if carrying an extra trolley",
  ],
};

export function getPackingChecklist(travelClass = "3A") {
  const specific = CLASS_SPECIFIC_PACKING[travelClass] || CLASS_SPECIFIC_PACKING["3A"];
  return [...COMMON_PACKING, ...specific].map((label, idx) => ({
    id: `${travelClass}-${idx}`,
    label,
  }));
}

export function getTrips() {
  try {
    const raw = localStorage.getItem(TRIPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTrips(list) {
  try {
    localStorage.setItem(TRIPS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export function formatCountdown(targetIso, nowMs = Date.now()) {
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) {
    return { label: "Invalid date", status: "past", diffMs: 0 };
  }
  const diff = targetMs - nowMs;
  if (diff <= 0) {
    const agoMins = Math.floor(Math.abs(diff) / 60000);
    if (agoMins < 180) {
      return {
        label: agoMins < 1 ? "Departing now!" : `Departed ${agoMins}m ago`,
        status: "live",
        diffMs: diff,
      };
    }
    return { label: "Completed / Past", status: "past", diffMs: diff };
  }

  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  const pad = (n) => String(n).padStart(2, "0");
  const label =
    days > 0
      ? `${days}d ${pad(hours)}h ${pad(mins)}m`
      : `${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;

  const status = diff < 3 * 3600 * 1000 ? "urgent" : diff < 24 * 3600 * 1000 ? "soon" : "upcoming";
  return { label, status, diffMs: diff };
}
