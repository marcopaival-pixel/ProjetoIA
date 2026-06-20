import type { PersonalityPreset } from "./types";

export const PERSONALITY_PRESETS: PersonalityPreset[] = [
  {
    id: "professional",
    label: "Profissional",
    description: "Formal, preciso e técnico",
    tone: "formal",
    traits: ["Preciso", "Confiável", "Objetivo"],
  },
  {
    id: "friendly",
    label: "Amigável",
    description: "Caloroso, acessível e empático",
    tone: "casual",
    traits: ["Empático", "Acolhedor", "Positivo"],
  },
  {
    id: "motivating",
    label: "Motivador",
    description: "Enérgico, positivo e inspirador",
    tone: "enthusiastic",
    traits: ["Energético", "Inspirador", "Proativo"],
  },
  {
    id: "expert",
    label: "Especialista",
    description: "Autoritativo, detalhista e confiável",
    tone: "authoritative",
    traits: ["Técnico", "Detalhista", "Referência"],
  },
  {
    id: "casual",
    label: "Casual",
    description: "Descontraído, moderno e próximo",
    tone: "relaxed",
    traits: ["Moderno", "Descontraído", "Direto"],
  },
  {
    id: "educator",
    label: "Educador",
    description: "Didático, paciente e claro",
    tone: "didactic",
    traits: ["Paciente", "Didático", "Claro"],
  },
];

export function getPersonalityPreset(id: string): PersonalityPreset | null {
  return PERSONALITY_PRESETS.find((p) => p.id === id) ?? null;
}

export function buildPersonalityPrompt(
  presetId: string,
  customPersonality?: string
): string {
  const preset = getPersonalityPreset(presetId);
  if (!preset) return customPersonality ?? "";

  const base = `Personalidade: ${preset.label}. ${preset.description}. Tom: ${preset.tone}. Traços: ${preset.traits.join(", ")}.`;
  if (customPersonality?.trim()) {
    return `${base}\n\nInstruções adicionais: ${customPersonality.trim()}`;
  }
  return base;
}
