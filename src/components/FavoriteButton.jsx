import { useEffect, useState } from "react";
import { FaStar, FaRegStar } from "react-icons/fa";
import {
  FAVORITES_EVENT,
  isFavoriteStation,
  isFavoriteTrain,
  toggleFavoriteStation,
  toggleFavoriteTrain,
} from "../utils/favorites.js";

/**
 * 1-click Pin/Save button for trains or stations (persisted in localStorage).
 */
export default function FavoriteButton({
  type = "train",
  number = "",
  code = "",
  name = "",
  route = "",
  className = "",
}) {
  const checkSaved = () =>
    type === "station" ? isFavoriteStation(code) : isFavoriteTrain(number);

  const [saved, setSaved] = useState(checkSaved);

  useEffect(() => {
    const sync = () => setSaved(checkSaved());
    sync();
    window.addEventListener(FAVORITES_EVENT, sync);
    return () => window.removeEventListener(FAVORITES_EVENT, sync);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, number, code]);

  const handleToggle = () => {
    if (type === "station") {
      setSaved(toggleFavoriteStation({ code, name }));
    } else {
      setSaved(toggleFavoriteTrain({ number, name, route }));
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      title={saved ? "Remove from saved" : "Save to My Trains"}
      className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
        saved
          ? "bg-amber-500/20 border-amber-400/60 text-amber-300 shadow-sm"
          : "bg-slate-900/70 hover:bg-amber-500/15 border-white/20 hover:border-amber-300/50 text-white"
      } rp-keep-white ${className}`}
    >
      {saved ? (
        <FaStar className="w-3 h-3 text-amber-300 rp-keep-white" />
      ) : (
        <FaRegStar className="w-3 h-3 rp-keep-white" />
      )}
      <span className="rp-keep-white">{saved ? "Saved" : "Save"}</span>
    </button>
  );
}
