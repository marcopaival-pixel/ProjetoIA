/** Modos visuais disponíveis para a IA Mãe Athenas */
export type AvatarMode = "orbital" | "human";

export type AvatarExpression =
  | "idle"
  | "happy"
  | "thinking"
  | "curious"
  | "surprised"
  | "worried"
  | "confident"
  | "listening"
  | "processing"
  | "speaking";

export type UnifiedAvatarState =
  | "idle"
  | "listening"
  | "thinking"
  | "speaking"
  | "error";

export const AVATAR_MODE_LABELS: Record<AvatarMode, string> = {
  orbital: "Athenas Orbital",
  human: "Athenas Humana",
};

export const DEFAULT_AVATAR_MODE: AvatarMode = "orbital";

export function isAvatarMode(value: unknown): value is AvatarMode {
  return value === "orbital" || value === "human";
}

export function parseAvatarMode(value: unknown, fallback: AvatarMode = DEFAULT_AVATAR_MODE): AvatarMode {
  return isAvatarMode(value) ? value : fallback;
}

export function toggleAvatarMode(current: AvatarMode): AvatarMode {
  return current === "orbital" ? "human" : "orbital";
}
