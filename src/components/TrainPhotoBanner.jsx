import { getCategoryPhoto } from "../utils/trainPhotos.js";

/**
 * Scenic train-family hero banner placed cleanly at the top of search result
 * headers on /live, /schedule, and /coaches.
 * Reuses the 26 real local photos inside `public/categories/` and `public/trains/`.
 */
export default function TrainPhotoBanner({
  trainName = "",
  trainNumber = "",
  subtitle = "",
  badge = "",
  actions = null,
}) {
  const photo = getCategoryPhoto(trainName);

  return (
    <div className="relative rounded-3xl overflow-hidden border border-slate-800/80 bg-slate-950 rp-keep-dark shadow-xl mb-5">
      <img
        src={photo}
        alt={trainName || `Train ${trainNumber}`}
        className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-slate-950/70 to-slate-950/40" />

      <div className="relative z-10 p-5 sm:p-6 flex flex-col md:flex-row md:items-end justify-between gap-4 min-h-[144px]">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-2">
            {badge && (
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-500/30 border border-indigo-300/40 text-indigo-100 rp-keep-white">
                {badge}
              </span>
            )}
            {trainNumber && (
              <span className="font-mono text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-slate-950/80 border border-amber-300/60 rp-keep-white" style={{ color: "#fcd34d" }}>
                #{trainNumber}
              </span>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white rp-keep-white tracking-tight leading-snug">
            {trainName || `Train #${trainNumber}`}
          </h2>
          {subtitle && (
            <p className="text-xs sm:text-sm text-slate-200/90 rp-keep-white mt-1 truncate">
              {subtitle}
            </p>
          )}
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
