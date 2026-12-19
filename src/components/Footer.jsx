import { Link } from "react-router-dom";
import { FaChevronRight } from "react-icons/fa";
import BrandLogo from "./BrandLogo.jsx";

const Footer = () => {
  return (
    <footer className="border-t border-slate-200/80 bg-white/60 mt-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7 mb-6">
          <div>
            <Link to="/" className="inline-flex items-center mb-2.5">
              <BrandLogo size={34} showText subtitle="Live Rail" lightText={false} />
            </Link>
            <p className="text-slate-500 text-xs leading-relaxed">
              Modern Indian Railways tracker with live status, station boards, coach berth blueprints &amp; official IRCTC fares.
            </p>
          </div>

          <div>
            <h4 className="text-slate-800 font-bold text-[11px] uppercase tracking-wider mb-2.5">
              Live &amp; Tracking
            </h4>
            <ul className="space-y-1.5">
              {[
                { name: "Live Train Status", path: "/live" },
                { name: "Station Board", path: "/station" },
                { name: "Live Alerts", path: "/alerts" },
                { name: "Delay Report", path: "/delay" },
              ].map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="group inline-flex items-center gap-1.5 text-slate-500 hover:text-indigo-600 text-xs font-medium transition-colors"
                  >
                    <FaChevronRight className="w-2 h-2 text-slate-300 group-hover:text-indigo-500" />
                    <span>{link.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-slate-800 font-bold text-[11px] uppercase tracking-wider mb-2.5">
              Plan &amp; Ticket
            </h4>
            <ul className="space-y-1.5">
              {[
                { name: "Journey Planner", path: "/planner" },
                { name: "Coach Layout", path: "/coaches" },
                { name: "Seat Availability", path: "/seats" },
                { name: "Fare Calculator", path: "/fare" },
              ].map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="group inline-flex items-center gap-1.5 text-slate-500 hover:text-indigo-600 text-xs font-medium transition-colors"
                  >
                    <FaChevronRight className="w-2 h-2 text-slate-300 group-hover:text-indigo-500" />
                    <span>{link.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-slate-800 font-bold text-[11px] uppercase tracking-wider mb-2.5">
              Live Data Stack
            </h4>
            <div className="rp-api-stack-box p-3.5 rounded-2xl space-y-1.5">
              <div className="rp-api-stack-title flex items-center gap-2 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Multi-API Connected</span>
              </div>
              <p className="rp-api-stack-sub text-[11px] leading-relaxed">
                RailRadar v1 • RapidAPI IRCTC v2 • Open-Meteo Weather
              </p>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200/70 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>© 2026 Railo • Live Indian Railways Tracker</span>
          <span className="font-mono">Always verify official timings on NTES / IRCTC</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
