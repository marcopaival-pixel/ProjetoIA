"use client";

import { LumenAvatar, type LumenSize, type LumenState } from "@/components/avatar/lumen-avatar";
import type { HUDState } from "@/components/avatar/hud-avatar";
import { ChildAvatar2DMascot } from "./avatar-2d-mascot";

interface ChildAIAvatarProps {
  state?: HUDState;
  primaryColor?: string;
  accentColor?: string;
  size?: "sm" | "md" | "lg" | "xl";
  aiName?: string;
  showLabel?: boolean;
  avatarType?: string;
  avatarConfig?: { style?: string; animation?: string } | null;
}

function toLumenState(state: HUDState): LumenState {
  if (state === "interrupted") return "idle";
  return state;
}

function toLumenSize(size: "sm" | "md" | "lg" | "xl"): LumenSize {
  if (size === "xl") return "xl";
  if (size === "lg") return "lg";
  if (size === "sm") return "sm";
  return "md";
}

/** Avatar do painel do cliente — visual distinto da IA Mãe (sem HUD premium). */
export function ChildAIAvatar({
  state = "idle",
  primaryColor = "#6366f1",
  accentColor = "#8b5cf6",
  size = "md",
  aiName = "Minha IA",
  showLabel = false,
  avatarType = "SPHERE",
  avatarConfig,
}: ChildAIAvatarProps) {
  const lumenState = toLumenState(state);

  if (avatarType === "AVATAR_2D") {
    return (
      <ChildAvatar2DMascot
        style={avatarConfig?.style}
        primaryColor={primaryColor}
        accentColor={accentColor}
        size={size}
        state={lumenState}
        aiName={aiName}
        showLabel={showLabel}
      />
    );
  }

  return (
    <LumenAvatar
      state={lumenState}
      primaryColor={primaryColor}
      secondaryColor={accentColor}
      size={toLumenSize(size)}
      showLabel={showLabel}
      label={aiName}
    />
  );
}
