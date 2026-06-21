/** Modos visuais disponíveis para a IA Mãe Athenas */
export type AvatarMode = "orbital" | "human";

/** Expressões emocionais do avatar humano */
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

/** Estado unificado de interação (independente do modo visual) */
export type UnifiedAvatarState =
  | "idle"
  | "listening"
  | "thinking"
  | "speaking"
  | "error";

export type AvatarDescriptor = {
  id: string;
  mode: AvatarMode;
  label: string;
  primaryColor: string;
  accentColor: string;
};

export type AvatarVisualProps = {
  mode: AvatarMode;
  state: UnifiedAvatarState;
  expression: AvatarExpression;
  listening: boolean;
  voiceVolume: number;
  micVolume: number;
  primaryColor: string;
  accentColor: string;
  emotion?: string;
};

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
