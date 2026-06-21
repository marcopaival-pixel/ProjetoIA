"use client";

import { cn } from "@/lib/utils";
import {
  AVATAR_MODE_LABELS,
  mapToAvatarExpression,
  type AvatarMode,
} from "@/lib/avatar";
import type { HUDState } from "@/components/avatar/hud-avatar";
import { HUDAvatar } from "@/components/avatar/hud-avatar";
import { HumanAvatar } from "@/components/avatar/human-avatar";

type Props = {
  mode: AvatarMode;
  state?: HUDState;
  emotion?: string;
  primaryColor?: string;
  size?: "sm" | "md" | "lg" | "xl" | "xxl" | "hero";
  premium?: boolean;
  micLevel?: number;
  listening?: boolean;
  onToggleMode?: () => void;
  showToggle?: boolean;
  className?: string;
};

/**
 * Gerenciador de Avatar — desacopla inteligência Athenas da representação visual.
 */
export function AvatarManager({
  mode,
  state = "idle",
  emotion = "normal",
  primaryColor = "#00f0ff",
  size = "lg",
  premium,
  micLevel = 0,
  listening = false,
  onToggleMode,
  showToggle = false,
  className,
}: Props) {
  const expression = mapToAvatarExpression(
    state === "interrupted" ? "idle" : state,
    emotion
  );
  const speaking = state === "speaking";

  return (
    <div className={cn("relative flex items-center justify-center", className)}>
      {showToggle && onToggleMode && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleMode();
          }}
          className="absolute top-0 right-0 z-10 w-9 h-9 rounded-full border border-cyan-500/30 bg-black/60 text-cyan-300 text-sm hover:scale-105 transition-transform"
          title={`Alternar para ${mode === "orbital" ? AVATAR_MODE_LABELS.human : AVATAR_MODE_LABELS.orbital}`}
          aria-label="Alternar avatar"
        >
          {mode === "orbital" ? "👤" : "◎"}
        </button>
      )}

      {mode === "orbital" ? (
        <HUDAvatar
          state={state}
          primaryColor={primaryColor}
          size={size}
          premium={premium}
          micLevel={micLevel}
        />
      ) : (
        <HumanAvatar
          expression={expression}
          micVolume={micLevel}
          voiceVolume={speaking ? 0.7 : 0}
          listening={listening || state === "listening"}
          speaking={speaking}
          className="w-[min(72vw,420px)] h-[min(72vw,420px)]"
        />
      )}
    </div>
  );
}
