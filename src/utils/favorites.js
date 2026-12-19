/**
 * LocalStorage-backed store for Saved / Favorite Trains & Stations.
 * Zero API quota required — dispatches a custom event so Dashboard and
 * Pin buttons stay synchronized across components.
 */

const STORAGE_KEY = "railo_favorites_v1";
export const FAVORITES_EVENT = "railo-favorites-updated";

const EMPTY_STATE = { trains: [], stations: [] };

export function getFavorites() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw);
    return {
      trains: Array.isArray(parsed?.trains) ? parsed.trains : [],
      stations: Array.isArray(parsed?.stations) ? parsed.stations : [],
    };
  } catch {
    return EMPTY_STATE;
  }
}

function saveFavorites(next) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(FAVORITES_EVENT));
  } catch {
    // ignore quota / private mode errors
  }
}

export function isFavoriteTrain(number) {
  const clean = String(number || "").trim();
  if (!clean) return false;
  return getFavorites().trains.some((t) => t.number === clean);
}

export function toggleFavoriteTrain({ number, name = "", route = "" }) {
  const clean = String(number || "").trim();
  if (!clean) return false;
  const current = getFavorites();
  const exists = current.trains.some((t) => t.number === clean);
  const trains = exists
    ? current.trains.filter((t) => t.number !== clean)
    : [
        {
          number: clean,
          name: name || `Train #${clean}`,
          route: route || "",
          savedAt: Date.now(),
        },
        ...current.trains,
      ].slice(0, 16);

  saveFavorites({ ...current, trains });
  return !exists;
}

export function isFavoriteStation(code) {
  const clean = String(code || "").trim().toUpperCase();
  if (!clean) return false;
  return getFavorites().stations.some((s) => s.code === clean);
}

export function toggleFavoriteStation({ code, name = "" }) {
  const clean = String(code || "").trim().toUpperCase();
  if (!clean) return false;
  const current = getFavorites();
  const exists = current.stations.some((s) => s.code === clean);
  const stations = exists
    ? current.stations.filter((s) => s.code !== clean)
    : [
        {
          code: clean,
          name: name || clean,
          savedAt: Date.now(),
        },
        ...current.stations,
      ].slice(0, 16);

  saveFavorites({ ...current, stations });
  return !exists;
}
