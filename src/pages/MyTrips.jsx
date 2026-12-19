import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FaBell,
  FaCalendarAlt,
  FaCheck,
  FaClock,
  FaCouch,
  FaPlus,
  FaSuitcaseRolling,
  FaTrain,
  FaTrash,
} from "react-icons/fa";
import {
  TRAVEL_CLASSES,
  formatCountdown,
  getPackingChecklist,
  getTrips,
  saveTrips,
} from "../utils/trips.js";
import { getCategoryPhoto } from "../utils/trainPhotos.js";
import AppHeader from "../components/AppHeader.jsx";
import Footer from "../components/Footer.jsx";

function defaultDateTime() {
  const d = new Date(Date.now() + 24 * 3600 * 1000);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return { date: `${yyyy}-${mm}-${dd}`, time: "16:50" };
}

export default function MyTrips() {
  const initDT = useMemo(() => defaultDateTime(), []);
  const [trips, setTrips] = useState(getTrips);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [activeTripId, setActiveTripId] = useState(() => getTrips()[0]?.id || "");

  // New trip form
  const [trainNumber, setTrainNumber] = useState("");
  const [trainName, setTrainName] = useState("");
  const [boardingStation, setBoardingStation] = useState("");
  const [journeyDate, setJourneyDate] = useState(initDT.date);
  const [departureTime, setDepartureTime] = useState(initDT.time);
  const [travelClass, setTravelClass] = useState("3A");
  const [note, setNote] = useState("");
  const [formErr, setFormErr] = useState("");
  const [notifMsg, setNotifMsg] = useState("");

  // Live 1-second countdown ticker
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const persistTrips = (next) => {
    setTrips(next);
    saveTrips(next);
  };

  const handleAddTrip = (e) => {
    e.preventDefault();
    const num = trainNumber.trim();
    if (!num) {
      setFormErr("Enter a train number (e.g. 12301).");
      return;
    }
    if (!journeyDate || !departureTime) {
      setFormErr("Pick both journey date and departure time.");
      return;
    }

    const newTrip = {
      id: `trip-${Date.now()}`,
      trainNumber: num,
      trainName: trainName.trim() || `Train #${num}`,
      boardingStation: boardingStation.trim().toUpperCase(),
      departureIso: `${journeyDate}T${departureTime}:00`,
      travelClass,
      note: note.trim(),
      checkedIds: [],
      createdAt: Date.now(),
    };

    const next = [newTrip, ...trips];
    persistTrips(next);
    setActiveTripId(newTrip.id);
    setTrainNumber("");
    setTrainName("");
    setBoardingStation("");
    setNote("");
    setFormErr("");
  };

  const handleDeleteTrip = (id) => {
    const next = trips.filter((t) => t.id !== id);
    persistTrips(next);
    if (activeTripId === id) {
      setActiveTripId(next[0]?.id || "");
    }
  };

  const handleToggleItem = (tripId, itemId) => {
    const next = trips.map((t) => {
      if (t.id !== tripId) return t;
      const checked = Array.isArray(t.checkedIds) ? t.checkedIds : [];
      const has = checked.includes(itemId);
      return {
        ...t,
        checkedIds: has
          ? checked.filter((x) => x !== itemId)
          : [...checked, itemId],
      };
    });
    persistTrips(next);
  };

  const handleRequestReminder = async (trip) => {
    if (typeof Notification === "undefined") {
      setNotifMsg("Browser notifications are not supported on this device.");
      return;
    }
    let perm = Notification.permission;
    if (perm === "default") {
      perm = await Notification.requestPermission();
    }
    if (perm !== "granted") {
      setNotifMsg("Notification permission blocked. Enable it in browser settings.");
      return;
    }
    const cd = formatCountdown(trip.departureIso, Date.now());
    new Notification(`Railo Reminder — #${trip.trainNumber}`, {
      body: `${trip.trainName} (${trip.travelClass})${
        trip.boardingStation ? ` from ${trip.boardingStation}` : ""
      } • ${cd.label}`,
      icon: "/icons/icon-192.png",
    });
    setNotifMsg(`Test reminder sent for #${trip.trainNumber}!`);
    setTimeout(() => setNotifMsg(""), 3500);
  };

  const activeTrip = trips.find((t) => t.id === activeTripId) || trips[0] || null;
  const checklist = activeTrip ? getPackingChecklist(activeTrip.travelClass) : [];
  const checkedSet = new Set(activeTrip?.checkedIds || []);
  const packedCount = checklist.filter((i) => checkedSet.has(i.id)).length;
  const progressPct = checklist.length
    ? Math.round((packedCount / checklist.length) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 flex flex-col">
      <div className="fixed inset-0 z-0 pointer-events-none rail-grid-bg opacity-70" />
      <AppHeader />

      <main className="relative z-10 flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-400 text-[10px] font-mono font-bold uppercase tracking-wider mb-2">
            <FaSuitcaseRolling className="w-2.5 h-2.5" />
            100% Offline • LocalStorage
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            My Trips &amp; Packing Checklist
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Save upcoming journeys for live boarding countdowns, reminder notes &amp; class-wise packing tips (0 API quota).
          </p>
        </div>

        {/* Add Upcoming Journey Form */}
        <form
          onSubmit={handleAddTrip}
          className="rounded-2xl border border-slate-800/90 bg-[#0b101b]/95 p-5 sm:p-6 shadow-xl space-y-4"
        >
          <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
            <FaPlus className="w-3 h-3 text-indigo-400" />
            Add Upcoming Journey
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                Train Number *
              </label>
              <input
                type="text"
                value={trainNumber}
                onChange={(e) => {
                  setTrainNumber(e.target.value);
                  if (formErr) setFormErr("");
                }}
                placeholder="e.g. 12301"
                className="w-full h-10 px-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-400"
              />
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                Train Name (Optional)
              </label>
              <input
                type="text"
                value={trainName}
                onChange={(e) => setTrainName(e.target.value)}
                placeholder="e.g. Howrah Rajdhani Express"
                className="w-full h-10 px-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-400"
              />
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                Boarding Station Code
              </label>
              <input
                type="text"
                value={boardingStation}
                onChange={(e) => setBoardingStation(e.target.value)}
                placeholder="e.g. HWH / NDLS"
                className="w-full h-10 px-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-white uppercase focus:outline-none focus:border-indigo-400"
              />
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                Journey Date *
              </label>
              <input
                type="date"
                value={journeyDate}
                onChange={(e) => setJourneyDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-400"
              />
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                Departure Time *
              </label>
              <input
                type="time"
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-400"
              />
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                Travel Class
              </label>
              <select
                value={travelClass}
                onChange={(e) => setTravelClass(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-400"
              >
                {TRAVEL_CLASSES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Reminder note (e.g. Reach platform 45m early, coach B3 seat 15)"
              className="flex-1 h-10 px-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-400"
            />
            <button
              type="submit"
              className="h-10 px-5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-xs font-extrabold text-white rp-keep-white inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              <FaPlus className="w-3 h-3 rp-keep-white" />
              <span>Save Trip</span>
            </button>
          </div>

          {formErr && <p className="text-xs text-rose-400">{formErr}</p>}
          {notifMsg && <p className="text-xs text-emerald-400">{notifMsg}</p>}
        </form>

        {/* Trips + Packing Checklist Split */}
        {trips.length === 0 ? (
          <div className="rounded-2xl border border-slate-800/90 bg-[#0b101b]/95 p-8 text-center">
            <FaClock className="w-8 h-8 text-indigo-400 mx-auto mb-3 opacity-80" />
            <h3 className="text-base font-extrabold text-white">
              No saved trips yet
            </h3>
            <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
              Add your upcoming train journey above to start a live boarding countdown and get a tailored packing checklist for your coach class.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Saved Trips List */}
            <div className="lg:col-span-5 space-y-3">
              {trips.map((trip) => {
                const cd = formatCountdown(trip.departureIso, nowMs);
                const selected = activeTrip?.id === trip.id;
                const badgeCls =
                  cd.status === "urgent"
                    ? "bg-rose-500/20 border-rose-400/50 text-rose-300"
                    : cd.status === "soon"
                      ? "bg-amber-500/20 border-amber-400/50 text-amber-300"
                      : cd.status === "live"
                        ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-300"
                        : "bg-slate-800/80 border-slate-700 text-slate-300";

                return (
                  <div
                    key={trip.id}
                    onClick={() => setActiveTripId(trip.id)}
                    className={`rounded-2xl overflow-hidden border transition-all cursor-pointer ${
                      selected
                        ? "border-indigo-400/80 ring-2 ring-indigo-500/30 bg-[#0b101b]"
                        : "border-slate-800/90 bg-[#0b101b]/95 hover:border-slate-700"
                    }`}
                  >
                    <div className="relative h-20 bg-slate-900 rp-keep-dark overflow-hidden">
                      <img
                        src={getCategoryPhoto(trip.trainName)}
                        alt={trip.trainName}
                        className="absolute inset-0 w-full h-full object-cover opacity-50"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-slate-950/65 to-slate-950/35" />
                      <div className="relative z-10 h-full px-4 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="font-mono text-[11px] font-extrabold px-2 py-0.5 rounded bg-slate-950/80 border border-amber-300/60 rp-keep-white"
                              style={{ color: "#fcd34d" }}
                            >
                              #{trip.trainNumber}
                            </span>
                            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-500/40 border border-indigo-300/40 text-white rp-keep-white">
                              {trip.travelClass}
                            </span>
                          </div>
                          <p className="text-sm font-extrabold text-white rp-keep-white mt-1 truncate">
                            {trip.trainName}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteTrip(trip.id);
                          }}
                          title="Delete trip"
                          className="w-7 h-7 rounded-lg bg-slate-950/70 hover:bg-rose-600 border border-white/15 flex items-center justify-center text-white rp-keep-white shrink-0 cursor-pointer"
                        >
                          <FaTrash className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    </div>

                    <div className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span
                          className={`font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg border ${badgeCls}`}
                        >
                          {cd.label}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          {new Date(trip.departureIso).toLocaleString("en-IN", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          {trip.boardingStation ? ` • ${trip.boardingStation}` : ""}
                        </span>
                      </div>

                      {trip.note && (
                        <p className="text-xs text-slate-300 bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-2">
                          {trip.note}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <Link
                          to={`/live?train=${encodeURIComponent(trip.trainNumber)}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-emerald-500/12 border border-emerald-500/25 text-emerald-300"
                        >
                          <FaTrain className="w-2.5 h-2.5" /> Live
                        </Link>
                        <Link
                          to={`/schedule?train=${encodeURIComponent(trip.trainNumber)}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-orange-500/12 border border-orange-500/25 text-orange-300"
                        >
                          <FaCalendarAlt className="w-2.5 h-2.5" /> Schedule
                        </Link>
                        <Link
                          to={`/coaches?train=${encodeURIComponent(trip.trainNumber)}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-amber-500/12 border border-amber-500/25 text-amber-300"
                        >
                          <FaCouch className="w-2.5 h-2.5" /> Coaches
                        </Link>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRequestReminder(trip);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-indigo-500/12 border border-indigo-500/25 text-indigo-300 cursor-pointer"
                        >
                          <FaBell className="w-2.5 h-2.5" /> Remind
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Class-Wise Packing Checklist */}
            {activeTrip && (
              <div className="lg:col-span-7 rounded-2xl border border-slate-800/90 bg-[#0b101b]/95 p-5 sm:p-6 shadow-xl space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                      <FaSuitcaseRolling className="text-indigo-400" />
                      {activeTrip.travelClass} Packing Checklist
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      For #{activeTrip.trainNumber} • {activeTrip.trainName}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-extrabold px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/40 text-indigo-300">
                    {packedCount}/{checklist.length} packed ({progressPct}%)
                  </span>
                </div>

                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-400 transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                <div className="space-y-2">
                  {checklist.map((item) => {
                    const checked = checkedSet.has(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleToggleItem(activeTrip.id, item.id)}
                        className={`w-full text-left flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                          checked
                            ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-300"
                            : "bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-200"
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            checked
                              ? "bg-emerald-500 border-emerald-400 text-white rp-keep-white"
                              : "border-slate-600 bg-transparent"
                          }`}
                        >
                          {checked && <FaCheck className="w-2.5 h-2.5 rp-keep-white" />}
                        </span>
                        <span
                          className={`text-xs font-medium ${
                            checked ? "line-through opacity-80" : ""
                          }`}
                        >
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
