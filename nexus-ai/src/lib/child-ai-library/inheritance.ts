import { nexusCoreClient } from "@/lib/nexus-core-client";
import type { ChildAILibraryTemplate } from "./types";

export type MotherAIInheritance = {
  knowledge: boolean;
  personality: boolean;
  voice: boolean;
};

export async function getMotherAIForInheritance() {
  return nexusCoreClient.getMotherAIForInheritance();
}

export function buildInheritedSystemPrompt(
  template: ChildAILibraryTemplate,
  inherit: MotherAIInheritance,
  motherPrompt?: string | null,
  motherPersonality?: string | null
): string {
  const parts: string[] = [template.systemPrompt];

  if (inherit.personality && motherPersonality) {
    parts.push(
      `\n\n--- Herança da IA Mãe (Athenas) ---\nContexto organizacional herdado: ${motherPersonality}`
    );
  }

  if (inherit.knowledge && motherPrompt) {
    parts.push(
      `\n\n--- Conhecimento Global Herdado ---\n${motherPrompt.slice(0, 500)}`
    );
  }

  parts.push(
    `\n\n--- Especialização ---\nVocê é ${template.name}, especialista em ${template.segment}. ${template.longDescription}`
  );

  return parts.join("");
}

export function resolveInheritedVoice(
  inherit: MotherAIInheritance,
  motherVoiceId?: string | null
): string | null {
  if (inherit.voice && motherVoiceId) return motherVoiceId;
  return null;
}
