import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FaArrowLeft } from "react-icons/fa";

const VARIANTS = {
  gradient: "bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/30 hover:border-emerald-500/50",
  emerald: "bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/30 hover:border-emerald-500/50",
  orange: "bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 border-orange-500/30 hover:border-orange-500/50",
  amber: "bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border-amber-500/30 hover:border-amber-500/50",
  cyan: "bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border-sky-500/30 hover:border-sky-500/50",
  teal: "bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 border-teal-500/30 hover:border-teal-500/50",
  rose: "bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border-rose-500/30 hover:border-rose-500/50",
  purple: "bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 border-purple-500/30 hover:border-purple-500/50",
  fuchsia: "bg-fuchsia-500/10 hover:bg-fuchsia-500/20 text-fuchsia-400 border-fuchsia-500/30 hover:border-fuchsia-500/50",
  default: "bg-slate-900/70 hover:bg-slate-800/80 text-slate-300 hover:text-white border-slate-700/60 hover:border-slate-600",
};

const AnimatedBackButton = ({
  to = "/",
  label = "Back to Dashboard",
  variant = "default",
  className = "",
  onClick,
}) => {
  const style = VARIANTS[variant] || VARIANTS.default;

  const content = (
    <motion.span
      whileHover={{ x: -3 }}
      whileTap={{ scale: 0.97 }}
      className={`group inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold border backdrop-blur-md transition-colors cursor-pointer ${style}`}
    >
      <FaArrowLeft className="w-3 h-3 transition-transform duration-200 group-hover:-translate-x-0.5" />
      <span>{label}</span>
    </motion.span>
  );

  return (
    <div className={`inline-block ${className}`}>
      {onClick ? (
        <button type="button" onClick={onClick} className="cursor-pointer">
          {content}
        </button>
      ) : (
        <Link to={to}>{content}</Link>
      )}
    </div>
  );
};

export default AnimatedBackButton;
