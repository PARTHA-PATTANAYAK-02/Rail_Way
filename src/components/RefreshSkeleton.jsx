import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "../context/ThemeContext.jsx";

function Skel({ className = "" }) {
  return <div className={`rp-skeleton ${className}`} aria-hidden="true" />;
}

/**
 * Fast, solid-background Skeleton Loader shown on page refresh
 * (after the welcome SplashScreen has already appeared once this session).
 */
export default function RefreshSkeleton({ onExitStart, onFinish }) {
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
    }, 650);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AnimatePresence onExitComplete={onFinish}>
      {visible && (
        <motion.div
          key="railo-refresh-skeleton"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
          }}
          onClick={dismiss}
          role="status"
          aria-label="Refreshing Railo"
          className="fixed inset-0 z-[200] p-3 flex gap-3 overflow-hidden select-none touch-none"
          style={{
            backgroundColor: isDark ? "#070910" : "#eef2f8",
          }}
        >
          {/* Sidebar Skeleton (desktop) */}
          <div
            className="hidden md:flex flex-col w-[228px] shrink-0 rounded-3xl p-4 gap-4 border"
            style={{
              backgroundColor: isDark ? "#0f1320" : "#ffffff",
              borderColor: isDark ? "rgba(255,255,255,0.08)" : "#e2e8f0",
            }}
          >
            <div className="flex items-center gap-2.5 pb-2">
              <Skel className="w-10 h-10 rounded-xl shrink-0" />
              <div className="flex-1 space-y-1.5">
                <Skel className="h-4 w-20 rounded-md" />
                <Skel className="h-2.5 w-14 rounded-md" />
              </div>
            </div>

            <Skel className="h-2.5 w-14 rounded-md mt-1" />
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <Skel key={n} className="h-9 w-full rounded-xl" />
              ))}
            </div>

            <Skel className="h-2.5 w-12 rounded-md mt-2" />
            <div className="space-y-2">
              {[1, 2, 3, 4].map((n) => (
                <Skel key={n} className="h-9 w-full rounded-xl" />
              ))}
            </div>
          </div>

          {/* Main Canvas Skeleton */}
          <div
            className="flex-1 rounded-3xl border overflow-hidden flex flex-col"
            style={{
              backgroundColor: isDark ? "#0c101b" : "#f8fafc",
              borderColor: isDark ? "rgba(255,255,255,0.08)" : "#e2e8f0",
            }}
          >
            {/* Sticky Header Skeleton */}
            <div
              className="h-16 px-5 sm:px-6 flex items-center justify-between border-b shrink-0"
              style={{
                borderColor: isDark ? "rgba(255,255,255,0.08)" : "#e2e8f0",
              }}
            >
              <div className="space-y-1.5">
                <Skel className="h-2.5 w-12 rounded-md" />
                <Skel className="h-5 w-32 rounded-md" />
              </div>
              <div className="flex items-center gap-2">
                <Skel className="hidden sm:block h-8 w-28 rounded-full" />
                <Skel className="h-8 w-8 rounded-full" />
                <Skel className="h-8 w-24 rounded-full" />
              </div>
            </div>

            {/* Content Skeleton */}
            <div className="flex-1 max-w-7xl w-full mx-auto px-5 sm:px-6 py-6 space-y-5 overflow-hidden">
              {/* Hero + Clock Row */}
              <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-4">
                <Skel className="h-52 sm:h-56 w-full rounded-3xl" />
                <Skel className="hidden lg:block h-56 w-full rounded-3xl" />
              </div>

              {/* 4 KPI Stat Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[1, 2, 3, 4].map((n) => (
                  <Skel key={n} className="h-28 w-full rounded-3xl" />
                ))}
              </div>

              {/* Module Grid Section */}
              <div className="space-y-3 pt-1">
                <Skel className="h-5 w-44 rounded-lg" />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div
                      key={n}
                      className="rounded-2xl p-4 border flex items-center gap-3"
                      style={{
                        backgroundColor: isDark ? "#121624" : "#ffffff",
                        borderColor: isDark ? "rgba(255,255,255,0.08)" : "#e2e8f0",
                      }}
                    >
                      <Skel className="w-11 h-11 rounded-2xl shrink-0" />
                      <div className="flex-1 space-y-2">
                        <Skel className="h-3.5 w-3/4 rounded-md" />
                        <Skel className="h-2.5 w-1/2 rounded-md" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
