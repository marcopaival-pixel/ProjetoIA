"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type SphereState = "idle" | "listening" | "thinking" | "speaking";

interface SphereAvatarProps {
  state?: SphereState;
  primaryColor?: string;
  size?: "sm" | "md" | "lg" | "xl";
  showLabel?: boolean;
  aiName?: string;
}

const sizeMap = {
  sm: { sphere: "w-12 h-12", rings: "w-16 h-16", label: "text-xs" },
  md: { sphere: "w-20 h-20", rings: "w-28 h-28", label: "text-sm" },
  lg: { sphere: "w-32 h-32", rings: "w-44 h-44", label: "text-base" },
  xl: { sphere: "w-48 h-48", rings: "w-64 h-64", label: "text-lg" },
};

export function SphereAvatar({
  state = "idle",
  primaryColor = "#6366f1",
  size = "md",
  showLabel = false,
  aiName = "Nexus AI",
}: SphereAvatarProps) {
  const dim = sizeMap[size];

  const stateClass: Record<SphereState, string> = {
    idle: "animate-[sphere-pulse_3s_ease-in-out_infinite]",
    listening: "animate-[sphere-pulse_1s_ease-in-out_infinite] scale-105",
    thinking: "animate-[spin_2s_linear_infinite] opacity-80",
    speaking: "animate-[sphere-pulse_0.5s_ease-in-out_infinite]",
  };

  const ringOpacity: Record<SphereState, number[]> = {
    idle: [0.2, 0.1, 0.05],
    listening: [0.5, 0.3, 0.15],
    thinking: [0.3, 0.2, 0.1],
    speaking: [0.6, 0.4, 0.2],
  };

  const ring = ringOpacity[state];

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative flex items-center justify-center">
        {/* Outer rings */}
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={cn(
              "absolute rounded-full border transition-all duration-500",
              state === "listening" || state === "speaking"
                ? "animate-ping"
                : "animate-none"
            )}
            style={{
              width: `${100 + (i + 1) * 30}%`,
              height: `${100 + (i + 1) * 30}%`,
              borderColor: primaryColor,
              opacity: ring[i],
              animationDuration: `${1.2 + i * 0.4}s`,
              animationDelay: `${i * 0.2}s`,
            }}
          />
        ))}

        {/* Core sphere */}
        <div
          className={cn(
            "rounded-full relative overflow-hidden flex items-center justify-center",
            dim.sphere,
            stateClass[state],
            "transition-all duration-300"
          )}
          style={{
            background: `radial-gradient(circle at 35% 35%, ${primaryColor}cc, ${primaryColor}88 50%, ${primaryColor}44)`,
            boxShadow: `0 0 30px ${primaryColor}66, 0 0 60px ${primaryColor}33, inset 0 0 20px ${primaryColor}22`,
          }}
        >
          {/* Inner glow */}
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: `radial-gradient(circle at 30% 25%, rgba(255,255,255,0.4) 0%, transparent 50%)`,
            }}
          />

          {/* Particles for speaking/listening */}
          {(state === "speaking" || state === "listening") && (
            <div className="absolute inset-0 flex items-center justify-center">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="absolute w-1 h-1 rounded-full bg-white/80"
                  style={{
                    animation: `waveform-particle 0.6s ease-in-out infinite`,
                    animationDelay: `${i * 0.12}s`,
                    transform: `translateX(${(i - 2) * 5}px)`,
                  }}
                />
              ))}
            </div>
          )}

          {/* Thinking spinner overlay */}
          {state === "thinking" && (
            <div
              className="absolute inset-2 rounded-full border-2 border-white/20 border-t-white/60 animate-spin"
              style={{ animationDuration: "1.5s" }}
            />
          )}
        </div>
      </div>

      {/* Label + state */}
      {showLabel && (
        <div className="text-center">
          <p className={cn("font-semibold text-white", dim.label)}>{aiName}</p>
          <p className="text-gray-500 text-xs mt-0.5 capitalize">
            {state === "idle" ? "Disponível" :
             state === "listening" ? "Ouvindo..." :
             state === "thinking" ? "Processando..." :
             "Falando..."}
          </p>
        </div>
      )}
    </div>
  );
}
