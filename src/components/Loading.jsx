import { motion } from "framer-motion";
import { FaTrain } from "react-icons/fa";

const Loading = ({ message = "Syncing railway telemetry..." }) => {
  return (
    <div className="w-full max-w-md mx-auto my-8">
      <div className="card-3d rounded-3xl p-7 flex flex-col items-center text-center">
        <div className="relative w-56 h-12 flex flex-col justify-end mb-4 overflow-hidden">
          <motion.div
            animate={{ x: ["-40%", "140%"] }}
            transition={{ duration: 1.7, repeat: Infinity, ease: "easeInOut" }}
            className="flex items-end gap-1 mb-1 w-28"
          >
            <div className="w-5 h-3.5 rounded-sm bg-pink-400" />
            <div className="w-5 h-3.5 rounded-sm bg-sky-400" />
            <div className="w-5 h-3.5 rounded-sm bg-indigo-400" />
            <div className="w-7 h-4 rounded-tr-lg rounded-tl-sm rounded-b-sm grad-violet flex items-center justify-center text-white">
              <FaTrain className="w-2.5 h-2.5 rp-keep-white" />
            </div>
          </motion.div>
          <div className="w-full h-1 bg-slate-200 rounded-full relative">
            <div className="w-full h-1.5 rail-track-sleepers opacity-50" />
          </div>
        </div>

        <p className="text-sm font-bold text-slate-800">{message}</p>
        <p className="text-[11px] font-mono text-slate-400 mt-1">
          Please wait a moment...
        </p>
      </div>
    </div>
  );
};

export default Loading;
