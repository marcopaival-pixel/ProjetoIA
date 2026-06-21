"use client";

import { AvatarManager } from "@/components/avatar/avatar-manager";
import type { AvatarMode } from "@/lib/avatar";
import type { HUDState } from "@/components/avatar/hud-avatar";
import { cn } from "@/lib/utils";

interface MotherAIAvatarHeroProps {
  state?: HUDState;
  size?: "sm" | "md" | "lg" | "xl" | "xxl" | "hero";
  primaryColor?: string;
  isActive?: boolean;
  showStatusDot?: boolean;
  premium?: boolean;
  className?: string;
  avatarMode?: AvatarMode;
  onToggleAvatarMode?: () => void;
}

export function MotherAIAvatarHero({
  state,
  size = "lg",
  primaryColor = "#00f0ff",
  isActive = true,
  showStatusDot = false,
  premium,
  className,
  avatarMode = "orbital",
  onToggleAvatarMode,
}: MotherAIAvatarHeroProps) {
  const avatarState: HUDState = state ?? (isActive ? "idle" : "interrupted");
  const usePremium =
    typeof premium === "boolean"
      ? premium
      : size === "xl" || size === "xxl" || size === "hero";

  return (
    <div
      className={cn("relative flex items-center justify-center overflow-visible", className)}
      style={{
        filter: `drop-shadow(0 0 32px ${primaryColor}44) drop-shadow(0 0 80px ${primaryColor}18)`,
      }}
    >
      <AvatarManager
        mode={avatarMode}
        state={avatarState}
        primaryColor={primaryColor}
        size={size}
        premium={usePremium}
        onToggleMode={onToggleAvatarMode}
        showToggle={!!onToggleAvatarMode}
      />
      {showStatusDot && (
        <div
          className={cn(
            "absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-[#0d0d14]",
            isActive ? "bg-green-400 shadow-[0_0_10px_rgba(74,222,128,0.8)]" : "bg-gray-500"
          )}
        />
      )}
    </div>
  );
}
