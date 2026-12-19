import { motion } from "framer-motion";
import {
  FaExclamationTriangle,
  FaRedo,
  FaHome,
  FaInfoCircle,
  FaLock,
} from "react-icons/fa";
import { Link } from "react-router-dom";

const VARIANTS = {
  error: {
    icon: FaExclamationTriangle,
    iconBg: "from-rose-400 to-pink-500",
    border: "border-rose-200",
    btn: "grad-pink text-white",
  },
  warning: {
    icon: FaExclamationTriangle,
    iconBg: "from-amber-400 to-orange-500",
    border: "border-amber-200",
    btn: "grad-amber text-white",
  },
  info: {
    icon: FaInfoCircle,
    iconBg: "from-sky-400 to-blue-500",
    border: "border-sky-200",
    btn: "grad-sky text-white",
  },
  locked: {
    icon: FaLock,
    iconBg: "from-violet-400 to-indigo-500",
    border: "border-indigo-200",
    btn: "grad-violet text-white",
  },
};

const ErrorDisplay = ({
  title = "Something went wrong",
  message = "An unexpected error occurred. Please try again.",
  onRetry,
  showRetry = true,
  showHome = true,
  variant = "error",
  badge,
  className = "",
}) => {
  const current = VARIANTS[variant] || VARIANTS.error;
  const Icon = current.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className={`w-full max-w-xl mx-auto my-6 ${className}`}
    >
      <div className={`card-3d rounded-3xl border ${current.border} p-6 sm:p-7`}>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div
            className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${current.iconBg} icon-3d flex items-center justify-center shrink-0`}
          >
            <Icon className="w-5 h-5 text-white rp-keep-white" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                {title}
              </h3>
              {badge && (
                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  {badge}
                </span>
              )}
            </div>
            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed mt-1">
              {message}
            </p>
          </div>
        </div>

        {(showRetry || showHome) && (
          <div className="flex flex-wrap items-center gap-2.5 mt-5 pt-4 border-t border-slate-100">
            {showRetry && (
              <button
                type="button"
                onClick={onRetry || (() => window.location.reload())}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-xs cursor-pointer rp-keep-white ${current.btn}`}
              >
                <FaRedo className="w-3 h-3 rp-keep-white" />
                <span className="rp-keep-white">{onRetry ? "Try Again" : "Refresh"}</span>
              </button>
            )}

            {showHome && (
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors"
              >
                <FaHome className="w-3 h-3" />
                <span>Dashboard</span>
              </Link>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default ErrorDisplay;
