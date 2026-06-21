import type { AvatarExpression, UnifiedAvatarState } from "./types";

type EmotionHint = string;

export function mapToAvatarExpression(
  state: UnifiedAvatarState,
  emotion: EmotionHint = "normal"
): AvatarExpression {
  if (state === "listening") return "listening";
  if (state === "thinking") return "processing";
  if (state === "speaking") return "speaking";
  if (state === "error") return "worried";

  switch (emotion) {
    case "success":
    case "green":
      return "happy";
    case "warning":
    case "yellow":
    case "orange":
      return "worried";
    case "error":
    case "red":
    case "black-red":
      return "worried";
    case "learning":
    case "blue":
    case "purple":
      return "thinking";
    default:
      return "idle";
  }
}

export function orbitalGlowIntensity(emotion: EmotionHint = "normal"): number {
  switch (emotion) {
    case "success":
    case "green":
      return 1;
    case "warning":
    case "yellow":
    case "orange":
      return 0.85;
    case "error":
    case "red":
    case "black-red":
      return 0.95;
    case "learning":
    case "blue":
    case "purple":
      return 0.75;
    default:
      return 0.65;
  }
}
