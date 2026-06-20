import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import { getAvatarPreset } from "./avatars";
import { getLibraryTemplateAsync } from "@/lib/child-ai-library/templates.server";
import { buildPersonalityPrompt } from "./personalities";
import {
  buildInheritedSystemPrompt,
  getMotherAIForInheritance,
  resolveInheritedVoice,
} from "./inheritance";
import { buildLibraryConfig } from "./versioning";
import type { CreateChildAIFromLibraryInput } from "./types";
import { childAISlug } from "./slug";
import { ensureChildAIKnowledgeBase } from "@/lib/org";
import { inheritKnowledgePackageForChildAI } from "@/lib/knowledge/inherit-package";

export async function createChildAIFromLibrary(
  organizationId: string,
  input: CreateChildAIFromLibraryInput,
  userId?: string
) {
  const template = await getLibraryTemplateAsync(input.templateId);
  if (!template) throw new Error("Template não encontrado na biblioteca.");

  const avatar = getAvatarPreset(input.avatarId);
  if (!avatar) throw new Error("Avatar inválido.");

  const slug = childAISlug(input.name);

  const existing = await db.childAI.findFirst({
    where: { organizationId, slug, deletedAt: null },
  });
  if (existing) throw new Error("Já existe uma IA com este nome.");

  const motherAI = await getMotherAIForInheritance();
  const motherSystemPrompt =
    typeof motherAI?.systemPrompt === "string" ? motherAI.systemPrompt : null;
  const motherPersonality =
    typeof motherAI?.personality === "string" ? motherAI.personality : null;
  const motherVoiceId =
    typeof motherAI?.voiceId === "string" ? motherAI.voiceId : null;

  const systemPrompt = buildInheritedSystemPrompt(
    template,
    input.inheritMotherAI,
    motherSystemPrompt,
    motherPersonality
  );

  const personalityText = buildPersonalityPrompt(
    input.personalityId,
    input.customPersonality
  );

  const voiceId = resolveInheritedVoice(input.inheritMotherAI, motherVoiceId);

  const libraryConfig = buildLibraryConfig({
    templateId: template.id,
    templateVersion: template.version,
    templateName: template.name,
    updatePolicy: input.updatePolicy,
    inheritMotherAI: input.inheritMotherAI,
    integrations: input.integrations,
    userId,
  });

  const childAI = await db.childAI.create({
    data: {
      organizationId,
      name: input.name,
      slug,
      segment: template.segment,
      description: template.description,
      systemPrompt,
      personality: personalityText,
      tone: template.tone,
      language: input.language ?? "pt-BR",
      primaryColor: input.primaryColor,
      accentColor: input.accentColor,
      avatarType: avatar.avatarType,
      avatarConfig: (avatar.config ?? undefined) as Prisma.InputJsonValue | undefined,
      voiceId,
      model: "gpt-4o",
      templateId: template.id,
      faq: template.faq ?? undefined,
      integrationSuggestions: input.integrations,
      config: libraryConfig as object,
    },
  });

  await ensureChildAIKnowledgeBase(organizationId, childAI.id, childAI.name);

  if (input.inheritMotherAI.knowledge) {
    await inheritKnowledgePackageForChildAI(childAI.id, template.id);
  }

  return { childAI, template };
}
