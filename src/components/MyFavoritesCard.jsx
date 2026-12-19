import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FaStar,
  FaTrain,
  FaBroadcastTower,
  FaCalendarAlt,
  FaCouch,
  FaTimes,
  FaSuitcaseRolling,
} from "react-icons/fa";
import {
  FAVORITES_EVENT,
  getFavorites,
  toggleFavoriteStation,
  toggleFavoriteTrain,
} from "../utils/favorites.js";
import { getCategoryPhoto } from "../utils/trainPhotos.js";

/**
 * Dashboard "My Trains & Stations" card — synced live with localStorage
 * whenever the user pins/unpins a train or station anywhere in Railo.
 */
export default function MyFavoritesCard() {
  const [favs, setFavs] = useState(getFavorites);

  useEffect(() => {
    const sync = () => setFavs(getFavorites());
    window.addEventListener(FAVORITES_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(FAVORITES_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const hasAny = favs.trains.length > 0 || favs.stations.length > 0;

  return (
    <section className="card-3d rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl grad-amber icon-3d flex items-center justify-center">
            <FaStar className="w-4 h-4 text-white rp-keep-white" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">
              My Saved Trains &amp; Stations
            </h2>
            <p className="text-[11px] text-slate-500">
              Pinned locally • 1-click track, schedule &amp; coaches
            </p>
          </div>
        </div>

        <Link
          to="/trips"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-xs font-bold transition-colors"
        >
          <FaSuitcaseRolling className="w-3.5 h-3.5" />
          <span>My Trips &amp; Checklist</span>
        </Link>
      </div>

      {!hasAny ? (
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-slate-900">
              No pinned trains or stations yet
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Tap the <strong className="text-amber-600">★ Save</strong> button on Live Status, Timetable, Coach Layout, or Station Board to pin shortcuts here.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/live?train=12301"
              className="text-[11px] font-bold px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white rp-keep-white transition-colors"
            >
              Try #12301
            </Link>
            <Link
              to="/station?code=HWH"
              className="text-[11px] font-bold px-3 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 transition-colors"
            >
              Station HWH
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {favs.trains.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {favs.trains.map((tr) => (
                <div
                  key={tr.number}
                  className="group relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 flex flex-col"
                >
                  <div className="relative h-20 overflow-hidden bg-slate-900 rp-keep-dark">
                    <img
                      src={getCategoryPhoto(tr.name)}
                      alt={tr.name}
                      loading="lazy"
                      className="w-full h-full object-cover opacity-75 group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
                    <span
                      className="absolute top-2 left-2.5 font-mono text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-slate-950/80 border border-amber-300/60 rp-keep-white"
                      style={{ color: "#fcd34d" }}
                    >
                      #{tr.number}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleFavoriteTrain({ number: tr.number })}
                      title="Unpin train"
                      aria-label={`Remove ${tr.number} from saved`}
                      className="absolute top-2 right-2 w-6 h-6 rounded-full bg-slate-950/75 hover:bg-rose-600 border border-white/20 flex items-center justify-center text-white rp-keep-white transition-colors cursor-pointer"
                    >
                      <FaTimes className="w-2.5 h-2.5" />
                    </button>
                    <p className="absolute bottom-2 left-2.5 right-2.5 text-xs font-extrabold text-white rp-keep-white truncate">
                      {tr.name}
                    </p>
                  </div>

                  <div className="p-2.5 flex items-center gap-1.5">
                    <Link
                      to={`/live?train=${encodeURIComponent(tr.number)}`}
                      className="flex-1 inline-flex items-center justify-center gap-1 text-[11px] font-bold py-1.5 rounded-lg bg-emerald-500/12 hover:bg-emerald-500/22 border border-emerald-500/25 text-emerald-700"
                    >
                      <FaTrain className="w-2.5 h-2.5" /> Live
                    </Link>
                    <Link
                      to={`/schedule?train=${encodeURIComponent(tr.number)}`}
                      className="flex-1 inline-flex items-center justify-center gap-1 text-[11px] font-bold py-1.5 rounded-lg bg-orange-500/12 hover:bg-orange-500/22 border border-orange-500/25 text-orange-700"
                    >
                      <FaCalendarAlt className="w-2.5 h-2.5" /> Time
                    </Link>
                    <Link
                      to={`/coaches?train=${encodeURIComponent(tr.number)}`}
                      className="flex-1 inline-flex items-center justify-center gap-1 text-[11px] font-bold py-1.5 rounded-lg bg-indigo-500/12 hover:bg-indigo-500/22 border border-indigo-500/25 text-indigo-700"
                    >
                      <FaCouch className="w-2.5 h-2.5" /> Coach
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          {favs.stations.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 mr-1">
                Saved Stations:
              </span>
              {favs.stations.map((st) => (
                <div
                  key={st.code}
                  className="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-full bg-slate-50 border border-slate-200"
                >
                  <Link
                    to={`/station?code=${encodeURIComponent(st.code)}`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 hover:text-indigo-600"
                  >
                    <FaBroadcastTower className="w-3 h-3 text-sky-500" />
                    <span className="font-mono">{st.code}</span>
                    {st.name && st.name !== st.code && (
                      <span className="text-[11px] font-medium text-slate-500 max-w-[140px] truncate">
                        {st.name}
                      </span>
                    )}
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleFavoriteStation({ code: st.code })}
                    title="Unpin station"
                    className="w-5 h-5 rounded-full hover:bg-rose-500/20 flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <FaTimes className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
