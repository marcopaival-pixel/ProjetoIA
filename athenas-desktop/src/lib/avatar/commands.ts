import { AVATAR_MODE_LABELS, type AvatarMode, toggleAvatarMode } from "./types";

export type AvatarCommandResult =
  | { matched: true; mode: AvatarMode; reply: string }
  | { matched: false };

const HUMAN_PATTERNS = [
  /ativar\s+modo\s+humano/i,
  /modo\s+humano/i,
  /avatar\s+humano/i,
  /ativar\s+athenas\s+humana/i,
];

const ORBITAL_PATTERNS = [
  /ativar\s+modo\s+hologr[aá]fico/i,
  /modo\s+hologr[aá]fico/i,
  /modo\s+orbital/i,
  /avatar\s+orbital/i,
  /avatar\s+hologr[aá]fico/i,
  /ativar\s+athenas\s+orbital/i,
];

const TOGGLE_PATTERNS = [/trocar\s+avatar/i, /alternar\s+avatar/i, /mudar\s+avatar/i];

function stripWakeWord(text: string): string {
  return text.replace(/^athenas,?\s*/i, "").trim();
}

export function resolveAvatarCommandFromText(
  text: string,
  currentMode: AvatarMode
): AvatarCommandResult {
  const normalized = stripWakeWord(text.trim());
  if (!normalized) return { matched: false };

  for (const pattern of HUMAN_PATTERNS) {
    if (pattern.test(normalized)) {
      return {
        matched: true,
        mode: "human",
        reply: `Modo ${AVATAR_MODE_LABELS.human} ativado. Estou aqui com você.`,
      };
    }
  }

  for (const pattern of ORBITAL_PATTERNS) {
    if (pattern.test(normalized)) {
      return {
        matched: true,
        mode: "orbital",
        reply: `Modo ${AVATAR_MODE_LABELS.orbital} ativado. Interface holográfica restaurada.`,
      };
    }
  }

  for (const pattern of TOGGLE_PATTERNS) {
    if (pattern.test(normalized)) {
      const next = toggleAvatarMode(currentMode);
      return {
        matched: true,
        mode: next,
        reply: `Alternando para ${AVATAR_MODE_LABELS[next]}.`,
      };
    }
  }

  return { matched: false };
}
