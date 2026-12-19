import { FaArrowRight } from "react-icons/fa";

const DEFAULT_TRAINS = [
  { number: "12301", name: "Howrah – New Delhi Rajdhani", meta: "1,453 km • 17h 15m" },
  { number: "12951", name: "Mumbai – New Delhi Rajdhani", meta: "1,384 km • 15h 32m" },
  { number: "22436", name: "New Delhi – Varanasi Vande Bharat", meta: "759 km • 8h 00m" },
  { number: "12002", name: "New Delhi – Bhopal Shatabdi", meta: "705 km • 8h 25m" },
  { number: "12259", name: "Sealdah – Bikaner Duronto", meta: "1,908 km • 23h 25m" },
  { number: "12860", name: "Howrah – Mumbai CSMT Gitanjali", meta: "1,968 km • 31h 15m" },
];

/**
 * Clean, rich empty state shown before a user runs a search so no page looks blank.
 * Supports clickable suggestion cards (trains, routes, or custom tips).
 */
export default function SearchEmptyState({
  icon: Icon,
  title = "Search to get started",
  subtitle = "Pick a popular train below or enter a train name/number above.",
  suggestions = DEFAULT_TRAINS,
  onSelectSuggestion,
  accentClass = "from-indigo-500 to-violet-500",
  tips = [],
}) {
  return (
    <div className="card-3d rounded-3xl p-6 sm:p-8 mt-2">
      <div className="flex flex-col items-center text-center max-w-lg mx-auto mb-6">
        {Icon && (
          <div
            className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${accentClass} icon-3d flex items-center justify-center mb-4`}
          >
            <Icon className="w-6 h-6 rp-keep-white text-white" />
          </div>
        )}
        <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
          {title}
        </h3>
        <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed">
          {subtitle}
        </p>
      </div>

      {/* Clickable Suggestions Grid */}
      {suggestions?.length > 0 && onSelectSuggestion && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {suggestions.map((item, idx) => (
            <button
              key={item.key || item.number || idx}
              type="button"
              onClick={() => onSelectSuggestion(item)}
              className="group text-left p-3.5 rounded-2xl bg-slate-50 hover:bg-indigo-50/70 border border-slate-200 hover:border-indigo-300 transition-all flex items-center justify-between gap-2.5 cursor-pointer"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-700 shrink-0">
                    {item.badge || item.number}
                  </span>
                </div>
                <p className="text-xs font-bold text-slate-900 mt-1.5 truncate">
                  {item.name}
                </p>
                {item.meta && (
                  <p className="text-[11px] font-mono text-slate-500 mt-0.5 truncate">
                    {item.meta}
                  </p>
                )}
              </div>
              <FaArrowRight className="w-3 h-3 text-slate-400 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
          ))}
        </div>
      )}

      {/* Optional Helpful Tips Strip (e.g. for PNR) */}
      {tips?.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-2">
          {tips.map((tip) => (
            <div
              key={tip.title}
              className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left"
            >
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-500 block">
                {tip.label}
              </span>
              <p className="text-xs font-bold text-slate-900 mt-1">{tip.title}</p>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                {tip.desc}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
