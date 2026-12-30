import { useState, useEffect, useRef, useMemo } from "react";
import { FaMapMarkerAlt, FaTimes, FaSpinner } from "react-icons/fa";

export default function StationSearchInput({
  stations = [],
  loading = false,
  label,
  code,
  displayValue,
  onSelectStation,
  accent = "emerald",
  placeholder = "Type station name or code...",
}) {
  const [query, setQuery] = useState(displayValue || "");
  const [prevDisplay, setPrevDisplay] = useState(displayValue);
  const [lastEmittedDisplay, setLastEmittedDisplay] = useState(displayValue || "");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef(null);
  const listRef = useRef(null);

  // Sync ONLY genuine external updates (swap button, URL params, preset cards)
  // — NEVER overwrite what the user is actively typing!
  if (displayValue !== prevDisplay) {
    setPrevDisplay(displayValue);
    if ((displayValue || "") !== lastEmittedDisplay) {
      setQuery(displayValue || "");
      setLastEmittedDisplay(displayValue || "");
      setIsOpen(false);
      setActiveIndex(-1);
    }
  }

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q || stations.length === 0) return [];

    const exactCode = [];
    const codePrefix = [];
    const namePrefix = [];
    const contains = [];

    for (const s of stations) {
      const c = s.code.toLowerCase();
      const n = s.name.toLowerCase();
      if (c === q) exactCode.push(s);
      else if (c.startsWith(q)) codePrefix.push(s);
      else if (n.startsWith(q)) namePrefix.push(s);
      else if (n.includes(q) || c.includes(q)) contains.push(s);

      if (exactCode.length + codePrefix.length + namePrefix.length + contains.length >= 60) {
        break;
      }
    }

    return [...exactCode, ...codePrefix, ...namePrefix, ...contains].slice(0, 25);
  }, [query, stations]);

  useEffect(() => {
    if (activeIndex >= 0 && listRef.current) {
      const el = listRef.current.children[activeIndex];
      if (el) el.scrollIntoView({ block: "nearest" });
    }
  }, [activeIndex]);

  const accentClasses =
    accent === "cyan"
      ? {
          icon: "text-sky-600",
          badge: "bg-sky-50 border-sky-200 text-sky-700",
          focus: "focus-within:border-sky-400",
          active: "bg-sky-50 text-sky-900",
        }
      : {
          icon: "text-indigo-600",
          badge: "bg-indigo-50 border-indigo-200 text-indigo-700",
          focus: "focus-within:border-indigo-400",
          active: "bg-indigo-50 text-indigo-900",
        };

  const handleSelect = (stn) => {
    const labelStr = `${stn.name} (${stn.code})`;
    setQuery(labelStr);
    setLastEmittedDisplay(labelStr);
    onSelectStation?.(stn.code, labelStr);
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    setLastEmittedDisplay(val);
    setActiveIndex(-1);
    setIsOpen(val.trim().length > 0);

    // Keep raw typed text intact — NEVER auto-expand mid-typing when a 2-letter
    // prefix happens to match an existing Indian Railways station code (e.g. KO, BA, DE)!
    const trimmed = val.trim().toUpperCase();
    const exactMatch = stations.find((s) => s.code === trimmed);
    const maybeCode = exactMatch
      ? exactMatch.code
      : /^[A-Z]{2,5}$/.test(trimmed)
        ? trimmed
        : "";
    onSelectStation?.(maybeCode, val);
  };

  const handleClear = () => {
    setQuery("");
    setLastEmittedDisplay("");
    onSelectStation?.("", "");
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e) => {
    if (!isOpen || filtered.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev < filtered.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : filtered.length - 1));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      handleSelect(filtered[activeIndex]);
    } else if (e.key === "Enter") {
      setIsOpen(false);
    } else if (e.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        className={`rounded-2xl bg-slate-50 border border-slate-200 ${accentClasses.focus} transition-colors px-3.5 py-2.5`}
      >
        <div className="flex items-center justify-between gap-2 mb-1">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <FaMapMarkerAlt className={`w-3 h-3 ${accentClasses.icon}`} />
            <span>{label}</span>
          </label>
          {code && (
            <span
              className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border ${accentClasses.badge}`}
            >
              {code}
            </span>
          )}
        </div>

        <div className="relative flex items-center">
          <input
            type="text"
            value={query}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onFocus={() => {
              if (query.trim().length > 0 && filtered.length > 0) setIsOpen(true);
            }}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder={placeholder}
            className="w-full bg-transparent pr-7 text-sm font-bold text-slate-900 placeholder-slate-400 focus:outline-none"
          />
          {loading ? (
            <FaSpinner className="absolute right-0 w-3.5 h-3.5 text-slate-400 animate-spin" />
          ) : (
            query && (
              <button
                type="button"
                onClick={handleClear}
                className="absolute right-0 p-1 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                aria-label="Clear station"
              >
                <FaTimes className="w-3 h-3" />
              </button>
            )
          )}
        </div>
      </div>

      {/* Floating suggestions */}
      {isOpen && query.trim().length > 0 && (
        <div className="rp-search-dropdown absolute left-0 right-0 top-[calc(100%+6px)] z-50 bg-white border border-slate-200 rounded-2xl shadow-[0_18px_40px_-10px_rgba(15,23,42,0.22)] overflow-hidden">
          {filtered.length > 0 ? (
            <div
              ref={listRef}
              className="max-h-64 overflow-y-auto custom-scrollbar divide-y divide-slate-100"
            >
              {filtered.map((stn, idx) => {
                const active = idx === activeIndex;
                return (
                  <button
                    key={stn.code}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelect(stn);
                    }}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                      active ? accentClasses.active : "hover:bg-slate-50 text-slate-800"
                    }`}
                  >
                    <span className="text-sm font-semibold truncate">{stn.name}</span>
                    <span
                      className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-md border shrink-0 ${accentClasses.badge}`}
                    >
                      {stn.code}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="px-4 py-3 text-xs text-slate-500 text-center">
              {loading ? "Loading stations..." : `No stations matching "${query}"`}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
