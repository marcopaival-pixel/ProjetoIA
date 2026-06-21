import type { AvatarDescriptor, AvatarMode } from "./types";
import { AVATAR_MODE_LABELS } from "./types";

/** Registro extensível de representações visuais — novos avatares entram aqui sem alterar o núcleo IA */
export const AVATAR_REGISTRY: Record<AvatarMode, AvatarDescriptor> = {
  orbital: {
    id: "athenas-orbital",
    mode: "orbital",
    label: AVATAR_MODE_LABELS.orbital,
    primaryColor: "#00f0ff",
    accentColor: "#6366f1",
  },
  human: {
    id: "athenas-human",
    mode: "human",
    label: AVATAR_MODE_LABELS.human,
    primaryColor: "#00f0ff",
    accentColor: "#818cf8",
  },
};

export function getAvatarDescriptor(mode: AvatarMode): AvatarDescriptor {
  return AVATAR_REGISTRY[mode];
}

export function listAvatarModes(): AvatarMode[] {
  return Object.keys(AVATAR_REGISTRY) as AvatarMode[];
}
