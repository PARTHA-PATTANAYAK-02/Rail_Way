import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FaHome, FaTrain, FaArrowLeft } from "react-icons/fa";

function ErrorPage() {
  return (
    <div className="py-16 px-4 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg text-center card-3d rounded-3xl p-8 sm:p-10"
      >
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-600 text-[10px] font-mono font-bold uppercase tracking-wider mb-4">
          <FaTrain className="w-3 h-3" /> Signal Lost
        </div>

        <h1 className="text-7xl sm:text-8xl font-extrabold font-mono bg-gradient-to-br from-indigo-600 via-violet-500 to-pink-500 bg-clip-text text-transparent tracking-tight">
          404
        </h1>
        <h2 className="text-xl font-extrabold text-slate-900 mt-2">
          Route Not Found
        </h2>
        <p className="text-sm text-slate-500 mt-2 leading-relaxed">
          The station or page URL you requested does not exist on Railo.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 mt-7">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl grad-violet text-white font-bold text-sm"
          >
            <FaHome className="w-3.5 h-3.5 rp-keep-white" />
            <span className="rp-keep-white">Dashboard</span>
          </Link>

          <button
            type="button"
            onClick={() => window.history.back()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition-colors cursor-pointer"
          >
            <FaArrowLeft className="w-3 h-3" />
            <span>Go Back</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export default ErrorPage;
