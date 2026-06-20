import type { AvatarPreset } from "./types";

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: "sphere-indigo",
    label: "Esfera Nexus",
    description: "Esfera animada com partículas — padrão Athenas",
    avatarType: "SPHERE",
    previewColor: "#6366f1",
    icon: "🔮",
    config: { style: "particles", glow: true },
  },
  {
    id: "sphere-emerald",
    label: "Esfera Emerald",
    description: "Esfera verde com pulso suave",
    avatarType: "SPHERE",
    previewColor: "#10b981",
    icon: "💚",
    config: { style: "pulse", glow: true },
  },
  {
    id: "sphere-amber",
    label: "Esfera Solar",
    description: "Esfera dourada energética",
    avatarType: "SPHERE",
    previewColor: "#f59e0b",
    icon: "☀️",
    config: { style: "solar", glow: true },
  },
  {
    id: "avatar-2d-professional",
    label: "Assistente 2D",
    description: "Personagem 2D profissional animado",
    avatarType: "AVATAR_2D",
    previewColor: "#0ea5e9",
    icon: "👤",
    config: { style: "professional", animation: "wave" },
  },
  {
    id: "avatar-2d-friendly",
    label: "Mascote Amigável",
    description: "Personagem 2D caloroso e acessível",
    avatarType: "AVATAR_2D",
    previewColor: "#ec4899",
    icon: "🤖",
    config: { style: "friendly", animation: "bounce" },
  },
  {
    id: "avatar-2d-expert",
    label: "Especialista 2D",
    description: "Avatar 2D com visual técnico",
    avatarType: "AVATAR_2D",
    previewColor: "#8b5cf6",
    icon: "🎓",
    config: { style: "expert", animation: "nod" },
  },
  {
    id: "sphere-crimson",
    label: "Esfera Crimson",
    description: "Esfera vermelha intensa para urgência",
    avatarType: "SPHERE",
    previewColor: "#ef4444",
    icon: "🔴",
    config: { style: "pulse", glow: true },
  },
  {
    id: "sphere-ocean",
    label: "Esfera Ocean",
    description: "Esfera azul oceânica calmante",
    avatarType: "SPHERE",
    previewColor: "#0ea5e9",
    icon: "🌊",
    config: { style: "wave", glow: true },
  },
];

export function getAvatarPreset(id: string): AvatarPreset | null {
  return AVATAR_PRESETS.find((a) => a.id === id) ?? null;
}
