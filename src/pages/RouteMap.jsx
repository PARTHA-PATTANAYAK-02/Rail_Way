import { useEffect, useState, useCallback, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapContainer,
  TileLayer,
  GeoJSON,
  CircleMarker,
  Popup,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import {
  FaTrain,
  FaSearch,
  FaMapMarkedAlt,
  FaMapMarkerAlt,
  FaSun,
  FaMoon,
  FaCalendarAlt,
  FaCouch,
  FaArrowRight,
} from "react-icons/fa";
import {
  cachedGet,
  CACHE_TTL,
  extractTrainNumber,
  parseApiError,
  formatDuration,
} from "../utils/api.js";
import AppHeader from "../components/AppHeader.jsx";
import Loading from "../components/Loading.jsx";
import Footer from "../components/Footer.jsx";
import ErrorDisplay from "../components/ErrorDisplay.jsx";
import TrainSearchInput from "../components/TrainSearchInput.jsx";
import SearchEmptyState from "../components/SearchEmptyState.jsx";

import "leaflet/dist/leaflet.css";

// Fits bounds whenever a new route loads, and flies to a station when clicked
function MapController({ geojson, focusTarget }) {
  const map = useMap();

  useEffect(() => {
    if (!geojson) return;
    try {
      const layer = L.geoJSON(geojson);
      const bounds = layer.getBounds();
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [36, 36] });
      }
    } catch {
      // ignore invalid geometry bounds
    }
  }, [geojson, map]);

  useEffect(() => {
    if (focusTarget?.lat != null && focusTarget?.lng != null) {
      map.flyTo([focusTarget.lat, focusTarget.lng], 11, { duration: 0.9 });
    }
  }, [focusTarget, map]);

  return null;
}

export default function RouteMap() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTrain = searchParams.get("train") || "";

  const [trainNumber, setTrainNumber] = useState(initialTrain);
  const [activeTrainNum, setActiveTrainNum] = useState("");
  const [routeData, setRouteData] = useState(null);
  const [trainMeta, setTrainMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [includeStops, setIncludeStops] = useState(true);
  const [darkMap, setDarkMap] = useState(false);
  const [stopFilter, setStopFilter] = useState("");
  const [focusTarget, setFocusTarget] = useState(null);

  const fetchRoute = useCallback(
    async (rawNumber, withStops = includeStops) => {
      const num = extractTrainNumber(rawNumber);
      if (!num) {
        setError("Please select or enter a valid train number.");
        return;
      }

      setLoading(true);
      setError("");
      setRouteData(null);
      setFocusTarget(null);
      setStopFilter("");

      try {
        const [routeRes, metaRes] = await Promise.allSettled([
          cachedGet(
            `/trains/${encodeURIComponent(num)}/route?format=geojson&stops=${withStops}`,
            { ttlMs: CACHE_TTL.STATIC }
          ),
          cachedGet(`/trains/${encodeURIComponent(num)}?haltsOnly=true`, {
            ttlMs: CACHE_TTL.STATIC,
          }),
        ]);

        if (routeRes.status === "rejected") {
          throw routeRes.reason;
        }

        const result = routeRes.value.data?.data || routeRes.value.data;
        setRouteData(result);
        setActiveTrainNum(num);
        setSearchParams({ train: num }, { replace: true });

        if (metaRes.status === "fulfilled") {
          setTrainMeta(metaRes.value.data?.data?.train || null);
        } else {
          setTrainMeta(null);
        }
      } catch (err) {
        const parsed = parseApiError(
          err,
          "Route geometry not found for this train number."
        );
        setError(parsed.message);
      } finally {
        setLoading(false);
      }
    },
    [includeStops, setSearchParams]
  );

  useEffect(() => {
    if (!initialTrain) return;
    const t = setTimeout(() => fetchRoute(initialTrain, true), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleStops = (checked) => {
    setIncludeStops(checked);
    if (activeTrainNum) {
      fetchRoute(activeTrainNum, checked);
    }
  };

  const geojsonFeature = routeData?.geojson;
  const stops = useMemo(
    () => (routeData?.stops || []).filter((s) => s.lat != null && s.lng != null),
    [routeData]
  );

  const filteredStops = useMemo(() => {
    const q = stopFilter.toLowerCase().trim();
    if (!q) return stops;
    return stops.filter(
      (s) =>
        s.name?.toLowerCase().includes(q) || s.code?.toLowerCase().includes(q)
    );
  }, [stops, stopFilter]);

  const coords = geojsonFeature?.geometry?.coordinates || [];
  let startPos = null;
  let endPos = null;
  if (stops.length > 0) {
    startPos = [stops[0].lat, stops[0].lng];
    endPos = [stops[stops.length - 1].lat, stops[stops.length - 1].lng];
  } else if (coords.length > 0) {
    const first = coords[0];
    const last = coords[coords.length - 1];
    if (Array.isArray(first) && first.length >= 2) startPos = [first[1], first[0]];
    if (Array.isArray(last) && last.length >= 2) endPos = [last[1], last[0]];
  }

  // Unique key ensures Leaflet replaces old GeoJSON layer when switching trains
  const geoKey = `${activeTrainNum}-${coords.length}-${includeStops}`;

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 flex flex-col">
      <div className="fixed inset-0 z-0 pointer-events-none rail-grid-bg opacity-70" />
      <AppHeader />

      <main className="relative z-10 flex-1 max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full">
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-sky-500/10 border border-sky-500/25 text-sky-400 text-[10px] font-mono font-bold uppercase tracking-wider mb-2">
            <FaMapMarkedAlt className="w-2.5 h-2.5" />
            GIS Corridor Map
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Train Route Map
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Interactive GeoJSON railway track geometry with clickable station stops.
          </p>
        </div>

        {/* Control Deck */}
        <div className="mb-6 p-4 rounded-2xl bg-[#0d1320]/95 border border-slate-700/80 shadow-xl space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchRoute(trainNumber, includeStops);
            }}
            className="flex flex-col sm:flex-row items-stretch gap-2"
          >
            <div className="flex-1 bg-slate-950/70 border border-slate-800 rounded-xl px-1 flex items-center">
              <TrainSearchInput
                trainNumber={trainNumber}
                setTrainNumber={setTrainNumber}
                onSelectTrain={(t) => fetchRoute(t.number, includeStops)}
                placeholder="Search train by name or number (e.g. 12301)..."
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-11 px-6 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <FaSearch className="w-3.5 h-3.5" />
              <span>Load Map</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeStops}
                onChange={(e) => handleToggleStops(e.target.checked)}
                className="accent-sky-500 w-3.5 h-3.5 cursor-pointer"
              />
              <span>Show all station pins &amp; stops list</span>
            </label>

            <button
              type="button"
              onClick={() => setDarkMap((v) => !v)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 hover:border-sky-500/50 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
            >
              {darkMap ? (
                <>
                  <FaMoon className="text-sky-400 w-3 h-3" /> Dark Tiles
                </>
              ) : (
                <>
                  <FaSun className="text-amber-400 w-3 h-3" /> Light Tiles
                </>
              )}
            </button>
          </div>
        </div>

        {loading && <Loading message="Plotting geographical railway corridor..." />}

        {error && !loading && (
          <ErrorDisplay
            title="Route Geometry Error"
            message={error}
            onRetry={() => fetchRoute(trainNumber, includeStops)}
          />
        )}

        {!routeData && !loading && !error && (
          <SearchEmptyState
            icon={FaMapMarkedAlt}
            title="Visualize any train route on the map"
            subtitle="Pick a train below or search above to plot its interactive GeoJSON railway corridor with clickable station stops."
            accentClass="from-sky-400 to-blue-500"
            onSelectSuggestion={(item) => {
              setTrainNumber(item.number);
              fetchRoute(item.number, includeStops);
            }}
          />
        )}

        <AnimatePresence>
          {routeData && !loading && !error && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-5"
            >
              {/* Train Summary Strip */}
              <div className="rounded-2xl border border-slate-800/90 bg-[#0b101b]/95 p-4 sm:p-5 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-sky-500/12 border border-sky-500/30 flex items-center justify-center text-sky-400 text-lg shrink-0">
                    <FaTrain />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg sm:text-xl font-extrabold text-white">
                        {trainMeta?.name || routeData.trainName || `Train #${activeTrainNum}`}
                      </h2>
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-sky-500/12 border border-sky-500/30 text-sky-300">
                        #{routeData.trainNumber || activeTrainNum}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap text-xs text-slate-400 mt-1">
                      {trainMeta?.source && trainMeta?.destination && (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="text-emerald-300 font-semibold">
                            {trainMeta.source.name}
                          </span>
                          <FaArrowRight className="w-2.5 h-2.5 text-slate-600" />
                          <span className="text-sky-300 font-semibold">
                            {trainMeta.destination.name}
                          </span>
                        </span>
                      )}
                      {trainMeta?.distance && (
                        <>
                          <span className="text-slate-600">•</span>
                          <span className="font-mono">{trainMeta.distance} km</span>
                        </>
                      )}
                      {trainMeta?.duration && (
                        <>
                          <span className="text-slate-600">•</span>
                          <span className="font-mono">{formatDuration(trainMeta.duration)}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/live?train=${activeTrainNum}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-300 transition-colors"
                  >
                    <FaTrain className="w-3 h-3" /> Live Status
                  </Link>
                  <Link
                    to={`/schedule?train=${activeTrainNum}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/25 text-orange-300 transition-colors"
                  >
                    <FaCalendarAlt className="w-3 h-3" /> Schedule
                  </Link>
                  <Link
                    to={`/coaches?train=${activeTrainNum}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-amber-300 transition-colors"
                  >
                    <FaCouch className="w-3 h-3" /> Coaches
                  </Link>
                </div>
              </div>

              {/* Map + Stops Split Layout */}
              <div
                className={`grid grid-cols-1 ${
                  includeStops && stops.length > 0 ? "lg:grid-cols-[1fr_320px]" : ""
                } gap-4`}
              >
                {/* Map */}
                <div className="rounded-2xl overflow-hidden border border-slate-800 shadow-2xl h-[540px] relative z-0">
                  <MapContainer
                    center={startPos || [22.5726, 88.3639]}
                    zoom={5}
                    scrollWheelZoom
                    style={{ height: "100%", width: "100%" }}
                  >
                    <TileLayer
                      key={darkMap ? "dark" : "light"}
                      attribution="&copy; OpenStreetMap &copy; CARTO"
                      url={
                        darkMap
                          ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                          : "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                      }
                    />

                    <MapController
                      geojson={geojsonFeature}
                      focusTarget={focusTarget}
                    />

                    {geojsonFeature && (
                      <GeoJSON
                        key={geoKey}
                        data={geojsonFeature}
                        style={{
                          color: "#38bdf8",
                          weight: 4,
                          opacity: 0.95,
                        }}
                      />
                    )}

                    {includeStops &&
                      stops.map((stop, idx) => {
                        const isFirst = idx === 0;
                        const isLast = idx === stops.length - 1;
                        return (
                          <CircleMarker
                            key={`${stop.code}-${stop.sequence}-${idx}`}
                            center={[stop.lat, stop.lng]}
                            radius={isFirst || isLast ? 8 : 3.5}
                            pathOptions={{
                              color: isFirst
                                ? "#10b981"
                                : isLast
                                  ? "#f43f5e"
                                  : "#38bdf8",
                              fillColor: isFirst
                                ? "#10b981"
                                : isLast
                                  ? "#f43f5e"
                                  : "#0ea5e9",
                              fillOpacity: 1,
                              weight: 2,
                            }}
                          >
                            <Popup>
                              <div className="min-w-[160px] text-xs">
                                <div className="font-bold text-white text-sm">
                                  {stop.name}
                                </div>
                                <div className="font-mono text-sky-400 mt-0.5">
                                  {stop.code} • Seq #{stop.sequence}
                                </div>
                                {isFirst && (
                                  <div className="text-emerald-400 font-bold mt-1">
                                    Origin Station
                                  </div>
                                )}
                                {isLast && (
                                  <div className="text-rose-400 font-bold mt-1">
                                    Destination Station
                                  </div>
                                )}
                              </div>
                            </Popup>
                          </CircleMarker>
                        );
                      })}

                    {!includeStops && startPos && (
                      <CircleMarker
                        center={startPos}
                        radius={8}
                        pathOptions={{
                          color: "#10b981",
                          fillColor: "#10b981",
                          fillOpacity: 1,
                          weight: 2,
                        }}
                      >
                        <Popup>Origin</Popup>
                      </CircleMarker>
                    )}

                    {!includeStops && endPos && (
                      <CircleMarker
                        center={endPos}
                        radius={8}
                        pathOptions={{
                          color: "#f43f5e",
                          fillColor: "#f43f5e",
                          fillOpacity: 1,
                          weight: 2,
                        }}
                      >
                        <Popup>Destination</Popup>
                      </CircleMarker>
                    )}
                  </MapContainer>
                </div>

                {/* Click-to-zoom Stops Sidebar */}
                {includeStops && stops.length > 0 && (
                  <div className="rounded-2xl border border-slate-800 bg-[#0b101b]/95 flex flex-col h-[540px] overflow-hidden shadow-xl">
                    <div className="p-3.5 border-b border-slate-800 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white flex items-center gap-1.5">
                          <FaMapMarkerAlt className="text-sky-400" />
                          Stations Along Route
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {filteredStops.length}
                        </span>
                      </div>
                      <input
                        type="text"
                        value={stopFilter}
                        onChange={(e) => setStopFilter(e.target.value)}
                        placeholder="Search station or code..."
                        className="w-full bg-slate-950 border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500/60"
                      />
                    </div>

                    <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-slate-800/60">
                      {filteredStops.map((stop, idx) => {
                        const isFirst = stop.sequence === stops[0]?.sequence;
                        const isLast =
                          stop.sequence === stops[stops.length - 1]?.sequence;
                        return (
                          <button
                            key={`${stop.code}-${stop.sequence}-${idx}`}
                            type="button"
                            onClick={() => setFocusTarget(stop)}
                            className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-800/50 transition-colors cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-white truncate">
                                {stop.name}
                              </p>
                              <p className="font-mono text-[10px] text-slate-500">
                                {stop.code} • #{stop.sequence}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                                isFirst
                                  ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                                  : isLast
                                    ? "bg-rose-500/15 border-rose-500/30 text-rose-300"
                                    : "bg-slate-900 border-slate-800 text-slate-400"
                              }`}
                            >
                              {isFirst ? "START" : isLast ? "END" : "ZOOM"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Map Legend */}
              <div className="flex flex-wrap items-center gap-5 px-1 text-[11px] font-mono text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  Origin
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
                  Route Track &amp; Stations
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  Destination
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
}
