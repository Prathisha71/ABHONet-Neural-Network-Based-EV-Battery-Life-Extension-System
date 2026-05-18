import React from 'react';
import { motion } from 'framer-motion';

export default function GaugeChart({ value, title, unit = '%', max = 100, color = 'cyan' }) {
  const percentage = Math.min(max, Math.max(0, value)) / max;
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - percentage * circumference;

  // Determine colors based on level and color scheme
  const getColorClasses = () => {
    if (percentage < 0.2) return { stroke: 'stroke-rose-500', text: 'text-rose-500', glow: 'shadow-rose-500/20' };
    if (percentage < 0.75) return { stroke: 'stroke-amber-500', text: 'text-amber-500', glow: 'shadow-amber-500/20' };
    return { stroke: 'stroke-cyan-500', text: 'text-cyan-400', glow: 'shadow-cyan-500/20' };
  };

  const activeColors = getColorClasses();

  return (
    <div className="flex flex-col items-center justify-center p-4">
      <div className="relative w-40 h-40 flex items-center justify-center">
        {/* Glow effect */}
        <div className={`absolute inset-4 rounded-full bg-slate-950 shadow-inner flex items-center justify-center`} />

        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
          {/* Background Track */}
          <circle
            cx="60"
            cy="60"
            r={radius}
            className="stroke-slate-800 fill-none"
            strokeWidth="8"
          />
          {/* Glowing Animated Value Arc */}
          <motion.circle
            cx="60"
            cy="60"
            r={radius}
            className={`fill-none ${activeColors.stroke}`}
            strokeWidth="8"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            strokeLinecap="round"
          />
        </svg>

        {/* Floating Metrics Center */}
        <div className="absolute flex flex-col items-center justify-center">
          <motion.span
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.8 }}
            className={`text-2xl font-black tracking-tight ${activeColors.text}`}
          >
            {value.toFixed(1)}
            <span className="text-xs font-semibold text-slate-400 ml-0.5">{unit}</span>
          </motion.span>
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mt-0.5">{title}</span>
        </div>
      </div>
    </div>
  );
}
