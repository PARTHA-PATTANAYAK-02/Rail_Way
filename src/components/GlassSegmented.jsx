import { motion } from "framer-motion";

/**
 * Liquid Glass Segmented Control (zero-lag spring sliding thumb)
 * Supports variant="default" (header/cards) and variant="hero" (over gradient hero).
 */
export default function GlassSegmented({
  options = [],
  value,
  onChange,
  layoutId = "glass-seg-thumb",
  size = "sm",
  variant = "default",
  className = "",
}) {
  const pad = size === "md" ? "px-3.5 py-1.5 text-xs" : "px-2.5 py-1 text-[11px]";
  const isHero = variant === "hero";

  return (
    <div
      className={`inline-flex items-center p-1 rounded-full gap-0.5 ${
        isHero
          ? "bg-white/20 border border-white/30"
          : "liquid-pill"
      } ${className}`}
      role="tablist"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            title={opt.title || opt.label}
            onClick={(e) => onChange?.(opt.value, e)}
            className={`relative rounded-full font-bold transition-colors cursor-pointer whitespace-nowrap z-10 ${pad} ${
              isHero
                ? active
                  ? "text-indigo-700"
                  : "text-white/90 hover:text-white"
                : active
                  ? "rp-seg-active-text"
                  : "rp-seg-idle-text"
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 460, damping: 34 }}
                className={`absolute inset-0 rounded-full -z-10 ${
                  isHero
                    ? "bg-white shadow-sm"
                    : "liquid-pill-thumb"
                }`}
              />
            )}
            <span className="inline-flex items-center gap-1.5">
              {opt.icon && <opt.icon className="w-3 h-3" />}
              <span>{opt.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
