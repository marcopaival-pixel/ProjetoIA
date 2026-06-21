import type { AvatarExpression, UnifiedAvatarState } from "./types";

type EmotionHint =
  | "normal"
  | "success"
  | "warning"
  | "error"
  | "learning"
  | string;

/**
 * Mapeia estado de interação + emoção do núcleo Athenas → expressão visual do avatar humano.
 * A inteligência permanece no núcleo; apenas a camada visual consome este mapeamento.
 */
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

/** Intensidade de brilho do avatar orbital (0–1) conforme emoção */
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
