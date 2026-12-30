import { useState, useEffect, useRef, useMemo } from "react";
import { FaTrain, FaTimes, FaSpinner } from "react-icons/fa";
import { getTrainsLookup } from "../utils/api.js";

export default function TrainSearchInput({
  trainNumber = "",
  setTrainNumber,
  onSelectTrain,
  placeholder = "Search train by name or number (e.g. Rajdhani, 12301)...",
  autoFocus = false,
  className = "",
}) {
  const [trainsList, setTrainsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(trainNumber || "");
  const [prevTrainNumber, setPrevTrainNumber] = useState(trainNumber);
  const [lastEmitted, setLastEmitted] = useState(trainNumber);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [lookupError, setLookupError] = useState(false);

  const [isFocused, setIsFocused] = useState(false);

  const containerRef = useRef(null);
  const listRef = useRef(null);
  const hasTypedRef = useRef(false);

  // Sync ONLY external trainNumber changes (presets, URL params, suggestion cards)
  // — NEVER overwrite while the user is actively typing or focused!
  if (trainNumber !== prevTrainNumber) {
    setPrevTrainNumber(trainNumber);
    if (trainNumber !== lastEmitted && !isFocused) {
      if (trainNumber) {
        const found = trainsList.find((t) => t.number === String(trainNumber));
        setQuery(found ? `${found.name} (${found.number})` : String(trainNumber));
      } else {
        setQuery("");
      }
      setLastEmitted(trainNumber);
      setIsOpen(false);
      setActiveIndex(-1);
    }
  }

  // Cached lookup load
  useEffect(() => {
    let mounted = true;
    getTrainsLookup()
      .then((list) => {
        if (mounted) {
          setTrainsList(list);
          // Only auto-label an initial URL/preset trainNumber before the user starts typing
          if (trainNumber && !hasTypedRef.current) {
            const found = list.find((t) => t.number === String(trainNumber));
            if (found) {
              setQuery((prev) =>
                prev.includes(found.name) ? prev : `${found.name} (${found.number})`
              );
            }
          }
        }
      })
      .catch(() => {
        if (mounted) setLookupError(true);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredTrains = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return [];

    // Prioritize train number prefix matches, then name prefix, then substring
    const numberMatches = [];
    const nameStarts = [];
    const otherMatches = [];

    for (const train of trainsList) {
      const num = train.number;
      const name = train.name.toLowerCase();
      const fullLabel = `${name} (${num})`;
      if (num.startsWith(q)) {
        numberMatches.push(train);
      } else if (name.startsWith(q)) {
        nameStarts.push(train);
      } else if (num.includes(q) || name.includes(q) || fullLabel.includes(q)) {
        otherMatches.push(train);
      }
      if (numberMatches.length + nameStarts.length + otherMatches.length >= 60) {
        break;
      }
    }

    return [...numberMatches, ...nameStarts, ...otherMatches].slice(0, 25);
  }, [query, trainsList]);

  // Keep active item visible when navigating with keyboard
  useEffect(() => {
    if (activeIndex >= 0 && listRef.current) {
      const el = listRef.current.children[activeIndex];
      if (el) el.scrollIntoView({ block: "nearest" });
    }
  }, [activeIndex]);

  const handleSelect = (train) => {
    hasTypedRef.current = true;
    setQuery(`${train.name} (${train.number})`);
    setLastEmitted(train.number);
    setTrainNumber?.(train.number);
    onSelectTrain?.(train);
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleChange = (e) => {
    const value = e.target.value;
    hasTypedRef.current = true;
    setQuery(value);
    // Keep user's exact text intact without mutating or auto-expanding while typing
    const nextVal = value.trim();
    setLastEmitted(nextVal);
    setTrainNumber?.(nextVal);
    setIsOpen(nextVal.length > 0);
    setActiveIndex(-1);
  };

  const handleClear = () => {
    hasTypedRef.current = true;
    setQuery("");
    setLastEmitted("");
    setTrainNumber?.("");
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e) => {
    if (!isOpen || filteredTrains.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev < filteredTrains.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev > 0 ? prev - 1 : filteredTrains.length - 1
      );
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      handleSelect(filteredTrains[activeIndex]);
    } else if (e.key === "Enter") {
      setIsOpen(false);
    } else if (e.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div ref={containerRef} className={`relative flex-1 w-full ${className}`}>
      <div className="relative flex items-center">
        <FaTrain className="absolute left-3.5 text-indigo-500 w-4 h-4 pointer-events-none z-10" />

        <input
          type="text"
          value={query}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            setIsFocused(true);
            if (query.trim() && filteredTrains.length > 0) setIsOpen(true);
          }}
          onBlur={() => {
            setIsFocused(false);
          }}
          autoFocus={autoFocus}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder={placeholder}
          className="w-full bg-transparent pl-10 pr-10 py-2.5 text-slate-900 placeholder-slate-400 text-sm font-semibold focus:outline-none"
        />

        <div className="absolute right-3 flex items-center gap-1.5">
          {loading && !query && (
            <FaSpinner className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
          )}
          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label="Clear search"
            >
              <FaTimes className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Floating 3D Dropdown — crisp, aligned, high z-index */}
      {isOpen && query.trim().length > 0 && (
        <div className="rp-search-dropdown absolute left-0 right-0 top-[calc(100%+10px)] z-50 bg-white border border-slate-200 rounded-2xl shadow-[0_22px_50px_-10px_rgba(15,23,42,0.28)] overflow-hidden">
          {filteredTrains.length > 0 ? (
            <div
              ref={listRef}
              className="max-h-72 overflow-y-auto custom-scrollbar divide-y divide-slate-100"
            >
              {filteredTrains.map((train, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={train.number}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelect(train);
                    }}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                      isActive
                        ? "bg-indigo-50 text-indigo-900"
                        : "hover:bg-slate-50 text-slate-800"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FaTrain
                        className={`w-3 h-3 shrink-0 ${
                          isActive ? "text-indigo-600" : "text-slate-400"
                        }`}
                      />
                      <span className="text-sm font-semibold truncate">
                        {train.name}
                      </span>
                    </div>

                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 shrink-0">
                      {train.number}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="px-4 py-3.5 text-xs text-slate-500 text-center leading-relaxed">
              {loading
                ? "Loading train directory..."
                : lookupError
                  ? "Lookup unavailable — press Track to search by train number."
                  : `No matching trains found for "${query.trim()}". You can still submit a 5-digit number.`}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
