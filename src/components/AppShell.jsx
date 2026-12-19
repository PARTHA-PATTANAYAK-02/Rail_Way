import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaHome,
  FaTrain,
  FaBroadcastTower,
  FaExclamationTriangle,
  FaCalendarAlt,
  FaRoute,
  FaCouch,
  FaMapMarkerAlt,
  FaExchangeAlt,
  FaChartBar,
  FaProjectDiagram,
  FaThLarge,
  FaTicketAlt,
  FaChair,
  FaRupeeSign,
  FaChevronLeft,
  FaBars,
  FaTimes,
  FaClock,
  FaSun,
  FaMoon,
  FaSuitcaseRolling,
  FaDownload,
} from "react-icons/fa";
import {
  SUPPORTED_LANGUAGES,
  useLanguage,
} from "../context/LanguageContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import GlassSegmented from "./GlassSegmented.jsx";
import BrandLogo from "./BrandLogo.jsx";
import RailoAIAssistant from "./RailoAIAssistant.jsx";

const NAV_GROUPS = [
  {
    heading: "Track",
    short: "TRACK",
    items: [
      { to: "/", label: "Dashboard", icon: FaHome },
      { to: "/live", label: "Live Status", icon: FaTrain },
      { to: "/station", label: "Station Board", icon: FaBroadcastTower },
      { to: "/alerts", label: "Live Alerts", icon: FaExclamationTriangle },
      { to: "/route", label: "GIS Route Map", icon: FaRoute },
    ],
  },
  {
    heading: "Plan",
    short: "PLAN",
    items: [
      { to: "/between", label: "Trains Between", icon: FaExchangeAlt },
      { to: "/planner", label: "Journey Planner", icon: FaProjectDiagram },
      { to: "/schedule", label: "Timetable", icon: FaCalendarAlt },
      { to: "/delay", label: "Delay Report", icon: FaChartBar },
      { to: "/explore", label: "Train Explorer", icon: FaThLarge },
      { to: "/trips", label: "My Trips", icon: FaSuitcaseRolling },
    ],
  },
  {
    heading: "Coach & Ticket",
    short: "BOOK",
    items: [
      { to: "/coaches", label: "Coach Layout", icon: FaCouch },
      { to: "/platform", label: "Platform Pos", icon: FaMapMarkerAlt },
      { to: "/pnr", label: "PNR Status", icon: FaTicketAlt },
      { to: "/seats", label: "Seat Avail.", icon: FaChair },
      { to: "/fare", label: "Fare Calc", icon: FaRupeeSign },
    ],
  },
];

const SIDEBAR_WIDE = 240;
const SIDEBAR_SLIM = 88;
const SIDEBAR_DELTA = SIDEBAR_WIDE - SIDEBAR_SLIM;

const PAGE_TITLES = Object.fromEntries(
  NAV_GROUPS.flatMap((g) => g.items.map((i) => [i.to, i.label]))
);

/** Isolated 1-second IST Clock with seconds so parent shell never re-renders! */
function LiveClockBadge() {
  const [timeStr, setTimeStr] = useState(() =>
    new Date().toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    })
  );

  useEffect(() => {
    const id = setInterval(() => {
      setTimeStr(
        new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="rp-clock-pill hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-mono font-bold tabular-nums">
      <FaClock className="w-3 h-3 text-indigo-500 shrink-0" />
      <span>{timeStr}</span>
      <span className="rp-clock-ist font-semibold hidden md:inline">IST</span>
    </div>
  );
}

/** Single Animated Sun/Moon 3D Toggle Button in the Top Header */
function AnimatedThemeButton({ theme, onToggle }) {
  const isDark = theme === "dark";
  return (
    <button
      type="button"
      onClick={(e) => onToggle(e)}
      aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      className="rp-theme-btn relative w-9 h-9 rounded-full flex items-center justify-center overflow-hidden cursor-pointer shrink-0"
    >
      <AnimatePresence mode="wait" initial={false}>
        {isDark ? (
          <motion.span
            key="moon"
            initial={{ rotate: -90, scale: 0.4, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 90, scale: 0.4, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center justify-center text-amber-300"
          >
            <FaSun className="w-4 h-4" />
          </motion.span>
        ) : (
          <motion.span
            key="sun"
            initial={{ rotate: 90, scale: 0.4, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: -90, scale: 0.4, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center justify-center text-indigo-600"
          >
            <FaMoon className="w-3.5 h-3.5" />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

export default function AppShell({ children, ready = true, firstLoad = false }) {
  const { pathname } = useLocation();
  const { lang, setLang } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  const [expanded, setExpanded] = useState(() => {
    try {
      const saved = localStorage.getItem("railpulse_sidebar");
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const desktopNavRef = useRef(null);
  const mobileNavRef = useRef(null);
  const mainPanelRef = useRef(null);
  const activeAnimRef = useRef(null);

  // Prevent background page scroll jitter while mobile drawer is open
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  // Listen for PWA install prompt (Chrome / Edge / Android)
  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
    } catch {
      // ignore cancelled prompt
    } finally {
      setInstallPrompt(null);
    }
  };

  // Auto-scroll sidebar smoothly so active route item is always visible
  useEffect(() => {
    const scrollContainer = (container) => {
      if (!container) return;
      const activeEl = container.querySelector('[data-active="true"]');
      if (!activeEl) return;
      const cRect = container.getBoundingClientRect();
      const eRect = activeEl.getBoundingClientRect();
      if (eRect.top < cRect.top + 16 || eRect.bottom > cRect.bottom - 16) {
        activeEl.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    };

    const t = setTimeout(() => {
      scrollContainer(desktopNavRef.current);
      if (mobileOpen) scrollContainer(mobileNavRef.current);
    }, 60);
    return () => clearTimeout(t);
  }, [pathname, mobileOpen]);

  const toggleSidebar = () => {
    const next = !expanded;
    // Cancel any in-flight FLIP animation cleanly (zero jank on rapid clicks!)
    if (activeAnimRef.current) {
      activeAnimRef.current.cancel();
      activeAnimRef.current = null;
    }

    // Pure GPU FLIP invert-play on the main canvas — ZERO per-frame layout/reflow!
    const el = mainPanelRef.current;
    if (el && window.matchMedia("(min-width: 1024px)").matches) {
      const fromX = next ? -SIDEBAR_DELTA : SIDEBAR_DELTA;
      activeAnimRef.current = el.animate(
        [
          { transform: `translate3d(${fromX}px, 0, 0)` },
          { transform: "translate3d(0px, 0, 0)" },
        ],
        {
          duration: 280,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        }
      );
      activeAnimRef.current.onfinish = () => {
        activeAnimRef.current = null;
      };
    }

    setExpanded(next);
    try {
      localStorage.setItem("railpulse_sidebar", String(next));
    } catch {
      // ignore
    }
  };

  const pageTitle = PAGE_TITLES[pathname] || "Railo";

  const renderNavItems = (isWide, onNavigate, navRef, pillId, isMobile = false) => (
    <motion.div
      ref={navRef}
      layoutScroll
      className={`flex-1 overflow-y-auto overflow-x-hidden no-scrollbar pt-2 pb-12 mb-2 space-y-3 ${
        isMobile ? "px-3.5" : "pl-[21px] pr-[22px]"
      }`}
    >
      {NAV_GROUPS.map((group) => (
        <div key={group.heading} className="space-y-1">
          <div className="relative h-5 flex items-center overflow-hidden">
            {/* Expanded full heading */}
            <p
              className={`rp-nav-heading absolute left-2.5 right-0 text-[10px] font-mono font-bold uppercase tracking-[0.16em] text-indigo-200/70 whitespace-nowrap ${
                isWide ? "rp-nav-heading-open" : "rp-nav-heading-closed"
              }`}
            >
              {group.heading}
            </p>
            {/* Collapsed compact label centered pixel-perfectly above 44px icons */}
            <span
              className={`rp-nav-heading absolute left-0 w-11 flex items-center justify-center text-[8px] font-mono font-bold uppercase tracking-[0.1em] text-indigo-200/60 select-none ${
                isWide ? "rp-nav-heading-closed" : "rp-nav-heading-open"
              }`}
            >
              {group.short}
            </span>
          </div>
          {group.items.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                data-active={active ? "true" : undefined}
                onClick={onNavigate}
                title={!isWide ? item.label : undefined}
                className={`rp-nav-item relative flex items-center h-10 rounded-2xl ${
                  isWide ? "w-full" : "rp-nav-item-collapsed w-11"
                } ${
                  active
                    ? "font-bold"
                    : "text-indigo-100/85 hover:text-white hover:bg-white/10 font-medium"
                }`}
              >
                {active &&
                  (pillId === "sidebar-active-pill-mobile" ? (
                    <span className="rp-nav-active absolute inset-0 z-0 rounded-2xl shadow-md pointer-events-none" />
                  ) : (
                    <motion.span
                      layoutId={pillId}
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 24,
                        mass: 0.7,
                      }}
                      className="rp-nav-active absolute inset-0 z-0 rounded-2xl shadow-md pointer-events-none"
                    />
                  ))}
                {/* Fixed 44px icon rail slot — icons stay dead-still at center when resizing! */}
                <span className="relative z-10 w-11 h-10 shrink-0 flex items-center justify-center">
                  <Icon
                    className={`rp-nav-icon w-4 h-4 shrink-0 ${
                      active ? "rp-nav-active-icon" : "text-indigo-200"
                    }`}
                  />
                </span>
                <span
                  className={`rp-nav-label relative z-10 text-[13px] whitespace-nowrap pr-3 ${
                    isWide ? "rp-nav-label-open" : "rp-nav-label-closed"
                  } ${active ? "rp-nav-active-text" : ""}`}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      ))}
    </motion.div>
  );

  return (
    <>
      <div className="rp-backdrop" />

      {/* Mobile Slide-Over Drawer — pure GPU compositor slide (zero backdrop-blur/spring jitter on phones!) */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="mobile-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              onClick={() => setMobileOpen(false)}
              style={{ willChange: "opacity" }}
              className="fixed inset-0 bg-black/62 z-[90] lg:hidden touch-none"
            />
            <motion.aside
              key="mobile-drawer"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              style={{ willChange: "transform" }}
              className="fixed left-0 top-0 h-[100dvh] w-[268px] max-w-[82vw] rounded-r-[26px] rounded-l-none rp-mobile-drawer text-white z-[100] flex flex-col overflow-hidden lg:hidden"
            >
              <div className="flex items-center justify-between px-4 pt-5 pb-4 border-b border-white/15">
                <Link
                  to="/"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center"
                >
                  <BrandLogo size={36} showText subtitle="Live Rail" lightText />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer active:scale-90 transition-transform"
                  aria-label="Close menu"
                >
                  <FaTimes className="w-3.5 h-3.5" />
                </button>
              </div>
              {renderNavItems(
                true,
                () => setMobileOpen(false),
                mobileNavRef,
                "sidebar-active-pill-mobile",
                true
              )}
              <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-black/35 to-transparent" />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="relative z-10 min-h-screen flex w-full pl-2 pr-2 py-2 sm:py-3 sm:pr-3 lg:pl-0 gap-3 overflow-x-clip">
        {/* Desktop Collapsible Flush-Left Sidebar — slow bouncy slide-out ONLY on first load after welcome screen! */}
        <motion.div
          initial={firstLoad ? { x: "-115%" } : false}
          animate={
            firstLoad
              ? { x: ready ? 0 : "-115%" }
              : { x: 0 }
          }
          transition={
            firstLoad
              ? {
                  type: "spring",
                  stiffness: 165,
                  damping: 13,
                  mass: 1.05,
                  delay: 0.14,
                }
              : { duration: 0 }
          }
          style={{ width: expanded ? SIDEBAR_WIDE : SIDEBAR_SLIM }}
          className="hidden lg:block shrink-0 relative sticky top-3 h-[calc(100vh-1.5rem)] select-none z-[60]"
        >
          {/* Layer 1: Real CSS-bordered flush-left dock frame (extra 36px left bleed so bouncy overshoot NEVER reveals a gap at x=0!) */}
          <div
            style={{
              left: -36,
              width: SIDEBAR_WIDE + 36,
              transform: `translate3d(${expanded ? 0 : -SIDEBAR_DELTA}px, 0, 0)`,
            }}
            className="rp-sidebar rp-sidebar-frame pointer-events-none absolute top-0 bottom-0 rounded-r-[26px] rounded-l-none overflow-hidden"
          />

          {/* Layer 2: Floating Seam Orb — rides the exact real right border edge on GPU transform! */}
          <button
            type="button"
            onClick={toggleSidebar}
            title={expanded ? "Collapse sidebar" : "Expand sidebar"}
            aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
            style={{
              left: SIDEBAR_WIDE - 14,
              transform: `translate3d(${expanded ? 0 : -SIDEBAR_DELTA}px, 0, 0)`,
            }}
            className="rp-orb-pos btn-3d-orb absolute top-[72px] w-7 h-7 rounded-full flex items-center justify-center text-indigo-600 z-50 cursor-pointer"
          >
            <motion.span
              initial={firstLoad ? { scale: 0 } : false}
              animate={{
                scale: firstLoad ? (ready ? 1 : 0) : 1,
                rotate: expanded ? 0 : 180,
              }}
              transition={{
                scale: firstLoad
                  ? { type: "spring", stiffness: 340, damping: 14, delay: 0.55 }
                  : { duration: 0 },
                rotate: { type: "spring", stiffness: 420, damping: 20 },
              }}
              className="flex items-center justify-center"
            >
              <FaChevronLeft className="w-2.5 h-2.5" />
            </motion.span>
          </button>

          {/* Layer 3: Fixed-width nav content clipped to EXACT inner rounded corners (extra left bleed matches frame during bounce!) */}
          <aside
            style={{
              width: SIDEBAR_WIDE,
              clipPath: expanded
                ? "inset(0 1px 0 0 round 0 25px 25px 0)"
                : `inset(0 ${SIDEBAR_DELTA + 1}px 0 0 round 0 25px 25px 0)`,
            }}
            className="rp-sidebar-clip absolute left-0 top-[1px] bottom-[1px] flex flex-col text-white rounded-r-[25px] rounded-l-none overflow-hidden z-10"
          >
            <Link
              to="/"
              className="flex items-center px-[23px] pt-5 pb-4 border-b border-white/15 overflow-hidden"
            >
              <BrandLogo
                size={40}
                showText={expanded}
                animateText
                subtitle="Live Rail"
                lightText
              />
            </Link>

            {renderNavItems(expanded, undefined, desktopNavRef, "sidebar-active-pill-desktop")}

            {/* Subtle rounded bottom fade cleanly clipped by round clip-path above */}
            <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-black/25 to-transparent" />
          </aside>
        </motion.div>

        {/* Main Content Panel (GPU FLIP ref — zero per-frame layout reflow!) */}
        <motion.div
          ref={mainPanelRef}
          initial={{ opacity: 0, y: 12 }}
          animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: 0.45, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
          className="flex-1 min-w-0 flex flex-col rounded-[26px] rp-canvas overflow-clip"
        >
          {/* Top Utility Header — strictly above page cards (z-50) with crisp frosted blur */}
          <motion.header
            initial={{ y: -12, opacity: 0 }}
            animate={ready ? { y: 0, opacity: 1 } : { y: -12, opacity: 0 }}
            transition={{ duration: 0.42, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="sticky top-0 z-50 rp-header flex items-center justify-between gap-2 px-4 sm:px-6 h-16"
          >
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden btn-3d-orb w-9 h-9 rounded-xl flex items-center justify-center text-indigo-600 cursor-pointer shrink-0"
                aria-label="Open menu"
              >
                <FaBars className="w-4 h-4" />
              </button>

              <div className="min-w-0">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-500 block leading-none">
                  Railo
                </span>
                <h2 className="text-sm sm:text-base font-extrabold truncate leading-tight">
                  {pageTitle}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {installPrompt && (
                <button
                  type="button"
                  onClick={handleInstallApp}
                  title="Install Railo App"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white rp-keep-white text-[11px] font-bold shadow-md shadow-indigo-500/25 cursor-pointer transition-all"
                >
                  <FaDownload className="w-2.5 h-2.5 rp-keep-white" />
                  <span className="hidden sm:inline rp-keep-white">Install</span>
                </button>
              )}

              <LiveClockBadge />

              <AnimatedThemeButton theme={theme} onToggle={toggleTheme} />

              <GlassSegmented
                layoutId="global-lang-pill"
                value={lang}
                onChange={setLang}
                options={SUPPORTED_LANGUAGES.map((l) => ({
                  value: l.code,
                  label: l.label,
                  title: l.name,
                }))}
              />
            </div>
          </motion.header>

          <div
            key={pathname}
            className={`flex-1 min-w-0 ${
              pathname === "/"
                ? ""
                : ready
                  ? "rp-page-theme"
                  : "rp-page-theme rp-page-staged"
            }`}
          >
            {children}
          </div>
        </motion.div>
      </div>

      <RailoAIAssistant />
    </>
  );
}
