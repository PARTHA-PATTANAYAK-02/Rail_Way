import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "../context/ThemeContext.jsx";

const BRAND_LETTERS = ["R", "a", "i", "l", "o"];

/**
 * Animated Welcome Splash Screen — runs on first load & every refresh.
 * Uses GPU-friendly transforms, SVG path draws, and theme-aware styling.
 */
export default function SplashScreen({ onExitStart, onFinish }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [visible, setVisible] = useState(true);

  const dismiss = () => {
    setVisible((prev) => {
      if (prev && onExitStart) onExitStart();
      return false;
    });
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      onExitStart?.();
    }, 1850);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AnimatePresence onExitComplete={onFinish}>
      {visible && (
        <motion.div
          key="railo-splash"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            scale: 1.035,
            transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
          }}
          onClick={dismiss}
          role="status"
          aria-label="Loading Railo"
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden select-none cursor-pointer touch-none"
          style={{
            backgroundColor: isDark ? "#070910" : "#f4f7fb",
            backgroundImage: isDark
              ? "radial-gradient(ellipse 75% 60% at 50% 42%, rgba(49,46,129,0.38) 0%, rgba(14,17,28,1) 58%, #070910 100%)"
              : "radial-gradient(ellipse 75% 60% at 50% 42%, rgba(199,210,254,0.65) 0%, rgba(241,245,252,1) 58%, #f4f7fb 100%)",
          }}
        >
          {/* Subtle Ambient Radial Glows (static GPU-friendly gradients, no heavy blur filters) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1.05 }}
            transition={{ duration: 1.1, ease: "easeOut" }}
            className="pointer-events-none absolute w-[460px] h-[460px] rounded-full"
            style={{
              background: isDark
                ? "radial-gradient(circle, rgba(14,165,233,0.18) 0%, rgba(16,185,129,0.09) 42%, transparent 72%)"
                : "radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(99,102,241,0.1) 45%, transparent 72%)",
            }}
          />

          {/* Horizontal High-Speed Light Streak */}
          <motion.div
            initial={{ x: "-120%", opacity: 0 }}
            animate={{ x: "120%", opacity: [0, 0.75, 0] }}
            transition={{ duration: 1.35, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute top-1/2 -translate-y-1/2 h-[2px] w-[62vw] max-w-2xl"
            style={{
              background: isDark
                ? "linear-gradient(90deg, transparent 0%, #38bdf8 45%, #34d399 65%, transparent 100%)"
                : "linear-gradient(90deg, transparent 0%, #6366f1 45%, #0ea5e9 65%, transparent 100%)",
            }}
          />

          {/* Center Logo Assembly */}
          <div className="relative flex flex-col items-center">
            {/* Expanding Pulse Ring behind Logo */}
            <div className="relative flex items-center justify-center mb-6">
              <motion.span
                initial={{ scale: 0.72, opacity: 0.65 }}
                animate={{ scale: 1.65, opacity: 0 }}
                transition={{
                  duration: 1.25,
                  delay: 0.18,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="pointer-events-none absolute w-24 h-24 rounded-[30px]"
                style={{
                  border: isDark
                    ? "1.5px solid rgba(56,189,248,0.45)"
                    : "1.5px solid rgba(79,70,229,0.38)",
                }}
              />

              {/* Animated Railo Bullet-Train Badge */}
              <motion.div
                initial={{ scale: 0.55, opacity: 0, y: 18 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                transition={{
                  type: "spring",
                  stiffness: 260,
                  damping: 20,
                  mass: 0.85,
                }}
                className="relative"
              >
                <svg
                  width={92}
                  height={92}
                  viewBox="0 0 64 64"
                  fill="none"
                  className="drop-shadow-[0_18px_36px_rgba(14,165,233,0.38)]"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient
                      id="railoSplashLogoBg"
                      x1="6"
                      y1="4"
                      x2="58"
                      y2="60"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop offset="0%" stopColor="#312e81" />
                      <stop offset="52%" stopColor="#0284c7" />
                      <stop offset="100%" stopColor="#10b981" />
                    </linearGradient>
                  </defs>

                  {/* Gradient Badge */}
                  <rect
                    width="64"
                    height="64"
                    rx="18"
                    fill="url(#railoSplashLogoBg)"
                  />

                  {/* Animated Border Stroke */}
                  <motion.rect
                    x="1.5"
                    y="1.5"
                    width="61"
                    height="61"
                    rx="16.5"
                    stroke="#ffffff"
                    strokeOpacity="0.42"
                    strokeWidth="2"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.85, delay: 0.08, ease: "easeInOut" }}
                  />

                  {/* Bullet Train Body gliding up */}
                  <motion.g
                    initial={{ y: 12, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{
                      duration: 0.55,
                      delay: 0.16,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <path
                      d="M19 44L25 22C26.5 16.5 29 14 32 14C35 14 37.5 16.5 39 22L45 44H19Z"
                      fill="#ffffff"
                    />
                    <path
                      d="M25.5 28C26.3 24.5 28.5 22.5 32 22.5C35.5 22.5 37.7 24.5 38.5 28L39.5 32H24.5L25.5 28Z"
                      fill="#0f172a"
                    />
                    {/* Animated Headlights */}
                    <motion.circle
                      cx="26.5"
                      cy="38.5"
                      r="2.4"
                      fill="#38bdf8"
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: [0, 1.35, 1], opacity: 1 }}
                      transition={{ duration: 0.45, delay: 0.52 }}
                    />
                    <motion.circle
                      cx="37.5"
                      cy="38.5"
                      r="2.4"
                      fill="#34d399"
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: [0, 1.35, 1], opacity: 1 }}
                      transition={{ duration: 0.45, delay: 0.58 }}
                    />
                  </motion.g>

                  {/* Drawing Rail Line */}
                  <motion.path
                    d="M16 50H48"
                    stroke="#ffffff"
                    strokeOpacity="0.92"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 0.5, delay: 0.35, ease: "easeOut" }}
                  />
                </svg>
              </motion.div>
            </div>

            {/* Staggered Letter Reveal: Railo */}
            <div className="flex items-center overflow-hidden">
              {BRAND_LETTERS.map((ch, i) => (
                <motion.span
                  key={ch}
                  initial={{ y: 34, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{
                    duration: 0.45,
                    delay: 0.32 + i * 0.055,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`text-4xl sm:text-5xl font-extrabold tracking-tight leading-none ${
                    ch === "o"
                      ? isDark
                        ? "text-cyan-400"
                        : "text-sky-600"
                      : isDark
                        ? "text-white"
                        : "text-slate-900"
                  }`}
                >
                  {ch}
                </motion.span>
              ))}
            </div>

            {/* Tagline */}
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.68, ease: "easeOut" }}
              className={`mt-2.5 text-[11px] font-mono font-semibold uppercase tracking-[0.26em] ${
                isDark ? "text-slate-400" : "text-slate-500"
              }`}
            >
              Live Indian Railways
            </motion.p>

            {/* Sleek Track Progress Bar */}
            <div
              className={`mt-7 w-44 h-1 rounded-full overflow-hidden ${
                isDark ? "bg-white/10" : "bg-slate-900/10"
              }`}
            >
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{
                  duration: 1.55,
                  delay: 0.15,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{ transformOrigin: "left center" }}
                className="h-full w-full rounded-full bg-gradient-to-r from-indigo-500 via-sky-400 to-emerald-400"
              />
            </div>

            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.7 }}
              transition={{ delay: 0.85, duration: 0.4 }}
              className={`mt-3 text-[10px] font-mono tracking-wider ${
                isDark ? "text-slate-500" : "text-slate-400"
              }`}
            >
              Initializing live telemetry • Tap to skip
            </motion.span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
