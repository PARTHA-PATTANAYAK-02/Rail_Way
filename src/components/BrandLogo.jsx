/**
 * Custom "Railo" Logo Mark — sleek high-speed bullet train nose in indigo→cyan→emerald badge
 */
export default function BrandLogo({
  size = 40,
  showText = false,
  animateText = false,
  subtitle = "Live Rail",
  lightText = true,
  className = "",
}) {
  const renderText = showText || animateText;
  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        className="shrink-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="railoLogoBg" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#312e81" />
            <stop offset="52%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="18" fill="url(#railoLogoBg)" />
        <rect
          x="1.5"
          y="1.5"
          width="61"
          height="61"
          rx="16.5"
          stroke="#ffffff"
          strokeOpacity="0.28"
          strokeWidth="2"
        />
        <path d="M19 44L25 22C26.5 16.5 29 14 32 14C35 14 37.5 16.5 39 22L45 44H19Z" fill="#ffffff" />
        <path d="M25.5 28C26.3 24.5 28.5 22.5 32 22.5C35.5 22.5 37.7 24.5 38.5 28L39.5 32H24.5L25.5 28Z" fill="#0f172a" />
        <circle cx="26.5" cy="38.5" r="2.3" fill="#38bdf8" />
        <circle cx="37.5" cy="38.5" r="2.3" fill="#34d399" />
        <path d="M16 50H48" stroke="#ffffff" strokeOpacity="0.88" strokeWidth="3.2" strokeLinecap="round" />
      </svg>

      {renderText && (
        <span
          className={`leading-none overflow-hidden whitespace-nowrap text-left ${
            animateText
              ? `rp-nav-label ${showText ? "rp-nav-label-open" : "rp-nav-label-closed"}`
              : ""
          }`}
        >
          <span
            className={`font-extrabold text-lg tracking-tight block ${
              lightText ? "text-white" : "text-slate-900"
            }`}
          >
            Rail<span className={lightText ? "text-cyan-300" : "text-sky-600"}>o</span>
          </span>
          {subtitle && (
            <span
              className={`text-[9px] font-mono font-semibold uppercase tracking-[0.2em] block mt-0.5 ${
                lightText ? "text-indigo-200/80" : "text-slate-500"
              }`}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
