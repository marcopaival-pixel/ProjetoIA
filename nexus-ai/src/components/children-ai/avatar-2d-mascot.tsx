"use client";

import type { LumenState } from "@/components/avatar/lumen-avatar";
import { cn } from "@/lib/utils";

const STYLE_ICONS: Record<string, string> = {
  professional: "👤",
  friendly: "🤖",
  expert: "🎓",
};

const SIZE_MAP = {
  sm: { box: 72, emoji: "text-3xl", label: "text-xs" },
  md: { box: 96, emoji: "text-4xl", label: "text-sm" },
  lg: { box: 128, emoji: "text-5xl", label: "text-base" },
  xl: { box: 160, emoji: "text-6xl", label: "text-lg" },
} as const;

type Size = keyof typeof SIZE_MAP;

interface ChildAvatar2DMascotProps {
  style?: string;
  primaryColor?: string;
  accentColor?: string;
  size?: Size;
  state?: LumenState;
  aiName?: string;
  showLabel?: boolean;
}

export function ChildAvatar2DMascot({
  style = "friendly",
  primaryColor = "#6366f1",
  accentColor = "#8b5cf6",
  size = "md",
  state = "idle",
  aiName = "Minha IA",
  showLabel = false,
}: ChildAvatar2DMascotProps) {
  const dim = SIZE_MAP[size];
  const icon = STYLE_ICONS[style] ?? "🤖";

  const stateLabel =
    state === "idle"
      ? "Disponível"
      : state === "listening"
        ? "Ouvindo..."
        : state === "thinking"
          ? "Processando..."
          : "Falando...";

  return (
    <div className="flex flex-col items-center gap-3 select-none">
      <div
        className={cn(
          "relative flex items-center justify-center rounded-3xl border-2 transition-transform duration-300",
          state === "listening" && "scale-105",
          state === "speaking" && "animate-pulse"
        )}
        style={{
          width: dim.box,
          height: dim.box,
          background: `linear-gradient(145deg, ${primaryColor}35, ${accentColor}20)`,
          borderColor: `${primaryColor}55`,
          boxShadow: `0 0 32px ${primaryColor}30, inset 0 0 24px ${primaryColor}12`,
        }}
      >
        <span className={dim.emoji}>{icon}</span>
        {state === "thinking" && (
          <div
            className="absolute inset-2 rounded-2xl border-2 border-white/20 border-t-white/70 animate-spin"
            style={{ animationDuration: "1.4s" }}
          />
        )}
      </div>

      {showLabel && (
        <div className="text-center">
          <p className={cn("font-semibold text-white", dim.label)}>{aiName}</p>
          <p className="text-gray-500 text-xs mt-0.5">{stateLabel}</p>
        </div>
      )}
    </div>
  );
}
