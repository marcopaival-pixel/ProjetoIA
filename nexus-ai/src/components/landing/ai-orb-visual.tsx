"use client";

import { motion } from "framer-motion";
import { Brain, Sparkles, Zap } from "lucide-react";

export function AiOrbVisual() {
  return (
    <div
      className="relative mx-auto flex aspect-square w-full max-w-lg items-center justify-center"
      aria-hidden
    >
      <div className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/20 via-violet-500/10 to-cyan-500/20 blur-3xl" />

      <motion.div
        className="absolute h-[88%] w-[88%] rounded-full border border-primary/20"
        animate={{ rotate: 360 }}
        transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
      />
      <motion.div
        className="absolute h-[72%] w-[72%] rounded-full border border-cyan-400/25 border-dashed"
        animate={{ rotate: -360 }}
        transition={{ duration: 22, repeat: Infinity, ease: "linear" }}
      />

      <motion.div
        className="landing-glass relative flex h-[58%] w-[58%] items-center justify-center rounded-full"
        animate={{ scale: [1, 1.04, 1] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      >
        <div className="absolute inset-3 rounded-full bg-gradient-to-br from-primary/30 via-violet-600/20 to-cyan-500/30" />
        <Brain className="relative z-10 h-16 w-16 text-primary sm:h-20 sm:w-20" />
      </motion.div>

      {[
        { icon: Sparkles, top: "8%", left: "12%", delay: 0 },
        { icon: Zap, top: "18%", right: "8%", delay: 0.5 },
        { icon: Brain, bottom: "12%", left: "6%", delay: 1 },
      ].map(({ icon: Icon, delay, ...pos }, i) => (
        <motion.div
          key={i}
          className="landing-glass absolute flex h-11 w-11 items-center justify-center rounded-xl"
          style={pos}
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 3, repeat: Infinity, delay, ease: "easeInOut" }}
        >
          <Icon className="h-5 w-5 text-primary" />
        </motion.div>
      ))}

      <svg className="absolute inset-0 h-full w-full opacity-40" viewBox="0 0 400 400">
        <motion.circle
          cx="200"
          cy="200"
          r="150"
          fill="none"
          stroke="url(#orbGradient)"
          strokeWidth="1"
          strokeDasharray="8 12"
          animate={{ rotate: 360 }}
          style={{ transformOrigin: "200px 200px" }}
          transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
        />
        <defs>
          <linearGradient id="orbGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
