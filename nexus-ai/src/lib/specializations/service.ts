import { db } from "@/lib/db";
import type { AthenasSpecializationStatus, AvatarType, Prisma } from "@prisma/client";
import { getAvatarPreset } from "@/lib/child-ai-library/avatars";
import { getPersonalityPreset } from "@/lib/child-ai-library/personalities";
import { logGlobalKnowledgeAudit } from "@/lib/global-knowledge/audit";

export type CreateSpecializationInput = {
  name: string;
  segment: string;
  description: string;
  systemPrompt?: string;
  personality?: string;
  personalityPresetId?: string;
  tone?: string;
  avatarPresetId?: string;
  knowledgePackageId?: string | null;
  primaryColor?: string;
  accentColor?: string;
  features?: string[];
  tags?: string[];
  createdById?: string;
};

export type UpdateSpecializationInput = Partial<CreateSpecializationInput> & {
  status?: AthenasSpecializationStatus;
};

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

async function uniqueSlug(base: string): Promise<string> {
  let slug = slugify(base) || "especializacao";
  let attempt = 0;
  while (true) {
    const candidate = attempt === 0 ? slug : `${slug}-${attempt}`;
    const exists = await db.athenasSpecialization.findUnique({ where: { slug: candidate } });
    if (!exists) return candidate;
    attempt++;
  }
}

function buildSystemPrompt(input: CreateSpecializationInput, personalityText: string): string {
  if (input.systemPrompt?.trim()) return input.systemPrompt.trim();
  return `Você é ${input.name}, IA Filha especializada em ${input.segment}. ${input.description}\n\nPersonalidade: ${personalityText}`;
}

export async function listSpecializations(status?: AthenasSpecializationStatus) {
  return db.athenasSpecialization.findMany({
    where: status ? { status } : undefined,
    include: {
      knowledgePackage: { select: { id: true, name: true, segment: true } },
      publishedTemplate: { select: { id: true, slug: true, installs: true, isPublic: true } },
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getSpecialization(id: string) {
  return db.athenasSpecialization.findUnique({
    where: { id },
    include: {
      knowledgePackage: { select: { id: true, name: true, segment: true } },
      publishedTemplate: { select: { id: true, slug: true, installs: true, isPublic: true } },
    },
  });
}

export async function createSpecialization(input: CreateSpecializationInput) {
  const personalityPreset = input.personalityPresetId
    ? getPersonalityPreset(input.personalityPresetId)
    : null;
  const personalityText =
    input.personality?.trim() ||
    personalityPreset?.description ||
    "Profissional, empático e focado em resultados.";

  const avatar = input.avatarPresetId ? getAvatarPreset(input.avatarPresetId) : null;

  const slug = await uniqueSlug(input.name);

  return db.athenasSpecialization.create({
    data: {
      name: input.name.trim(),
      slug,
      segment: input.segment.trim(),
      description: input.description.trim(),
      systemPrompt: buildSystemPrompt(input, personalityText),
      personality: personalityText,
      tone: input.tone ?? personalityPreset?.tone ?? "formal",
      avatarType: (avatar?.avatarType ?? "SPHERE") as AvatarType,
      avatarPresetId: input.avatarPresetId ?? avatar?.id ?? "sphere-indigo",
      personalityPresetId: input.personalityPresetId ?? personalityPreset?.id ?? "professional",
      knowledgePackageId: input.knowledgePackageId || null,
      primaryColor: input.primaryColor ?? avatar?.previewColor ?? "#6366f1",
      accentColor: input.accentColor ?? "#8b5cf6",
      features: input.features ?? [],
      tags: input.tags ?? [],
      createdById: input.createdById,
      status: "DRAFT",
    },
    include: {
      knowledgePackage: { select: { id: true, name: true, segment: true } },
    },
  });
}

export async function updateSpecialization(id: string, input: UpdateSpecializationInput) {
  const existing = await db.athenasSpecialization.findUnique({ where: { id } });
  if (!existing) return null;
  if (existing.status === "PUBLISHED" && input.status !== "ARCHIVED") {
    throw new Error("Especialização publicada só pode ser arquivada.");
  }

  const personalityPreset = input.personalityPresetId
    ? getPersonalityPreset(input.personalityPresetId)
    : null;
  const avatar = input.avatarPresetId ? getAvatarPreset(input.avatarPresetId) : null;

  const data: Prisma.AthenasSpecializationUpdateInput = {
    ...(input.name !== undefined && { name: input.name.trim() }),
    ...(input.segment !== undefined && { segment: input.segment.trim() }),
    ...(input.description !== undefined && { description: input.description.trim() }),
    ...(input.systemPrompt !== undefined && { systemPrompt: input.systemPrompt }),
    ...(input.personality !== undefined && { personality: input.personality }),
    ...(input.tone !== undefined && { tone: input.tone }),
    ...(input.primaryColor !== undefined && { primaryColor: input.primaryColor }),
    ...(input.accentColor !== undefined && { accentColor: input.accentColor }),
    ...(input.knowledgePackageId !== undefined && {
      knowledgePackage: input.knowledgePackageId
        ? { connect: { id: input.knowledgePackageId } }
        : { disconnect: true },
    }),
    ...(input.features !== undefined && { features: input.features }),
    ...(input.tags !== undefined && { tags: input.tags }),
    ...(input.status !== undefined && { status: input.status }),
    ...(input.personalityPresetId !== undefined && {
      personalityPresetId: input.personalityPresetId,
      tone: personalityPreset?.tone ?? input.tone,
    }),
    ...(input.avatarPresetId !== undefined && {
      avatarPresetId: input.avatarPresetId,
      avatarType: (avatar?.avatarType ?? existing.avatarType) as AvatarType,
      primaryColor: avatar?.previewColor ?? input.primaryColor,
    }),
  };

  if (input.name && input.name !== existing.name && existing.status !== "PUBLISHED") {
    data.slug = await uniqueSlug(input.name);
  }

  if (!input.systemPrompt && (input.name || input.description || input.personality)) {
    data.systemPrompt = buildSystemPrompt(
      {
        name: input.name ?? existing.name,
        segment: input.segment ?? existing.segment,
        description: input.description ?? existing.description,
        personality: input.personality ?? existing.personality,
      },
      input.personality ?? existing.personality
    );
  }

  return db.athenasSpecialization.update({
    where: { id },
    data,
    include: {
      knowledgePackage: { select: { id: true, name: true, segment: true } },
      publishedTemplate: { select: { id: true, slug: true, installs: true } },
    },
  });
}

export async function markSpecializationReady(id: string) {
  const spec = await db.athenasSpecialization.findUnique({ where: { id } });
  if (!spec) return null;
  if (spec.status !== "DRAFT") throw new Error("Apenas rascunhos podem ser marcados como prontos.");

  return db.athenasSpecialization.update({
    where: { id },
    data: { status: "READY" },
    include: { knowledgePackage: { select: { id: true, name: true } } },
  });
}

export async function publishSpecialization(id: string, publishedById?: string) {
  const spec = await db.athenasSpecialization.findUnique({
    where: { id },
    include: { knowledgePackage: true, publishedTemplate: true },
  });

  if (!spec) return null;
  if (spec.status !== "READY" && spec.status !== "PUBLISHED") {
    throw new Error("Marque a especialização como READY antes de publicar.");
  }

  if (spec.publishedTemplateId && spec.publishedTemplate) {
    const updatedTemplate = await db.aITemplate.update({
      where: { id: spec.publishedTemplateId },
      data: buildTemplatePayload(spec),
    });

    await logGlobalKnowledgeAudit({
      action: "SPECIALIZATION_REPUBLISH",
      summary: `Especialização "${spec.name}" republicada no marketplace (template ${updatedTemplate.id}).`,
      packageId: spec.knowledgePackageId,
      after: { templateId: updatedTemplate.id, specializationId: spec.id },
    });

    return db.athenasSpecialization.findUnique({
      where: { id },
      include: {
        knowledgePackage: { select: { id: true, name: true } },
        publishedTemplate: true,
      },
    });
  }

  const template = await db.aITemplate.create({
    data: buildTemplatePayload(spec),
  });

  const published = await db.athenasSpecialization.update({
    where: { id },
    data: {
      status: "PUBLISHED",
      publishedTemplateId: template.id,
      publishedAt: new Date(),
    },
    include: {
      knowledgePackage: { select: { id: true, name: true } },
      publishedTemplate: true,
    },
  });

  await logGlobalKnowledgeAudit({
    action: "SPECIALIZATION_PUBLISH",
    summary: `Especialização "${spec.name}" publicada como template oficial (${template.id}).`,
    packageId: spec.knowledgePackageId,
    after: { templateId: template.id, specializationId: spec.id },
  });

  return published;
}

function buildTemplatePayload(
  spec: Prisma.AthenasSpecializationGetPayload<{ include: { knowledgePackage: true } }>
): Prisma.AITemplateCreateInput {
  const features = Array.isArray(spec.features) ? (spec.features as string[]) : [];
  const tags = Array.isArray(spec.tags) ? (spec.tags as string[]) : [];

  return {
    name: spec.name,
    slug: spec.slug,
    segment: spec.segment,
    description: spec.description,
    icon: "✨",
    systemPrompt: spec.systemPrompt,
    personality: spec.personality,
    language: spec.language,
    primaryColor: spec.primaryColor,
    isPublic: true,
    faq: [],
    integrations: {
      source: "athenas-lab",
      specializationId: spec.id,
      knowledgePackageId: spec.knowledgePackageId,
      avatarPresetId: spec.avatarPresetId,
      personalityPresetId: spec.personalityPresetId,
      avatarType: spec.avatarType,
      tone: spec.tone,
      accentColor: spec.accentColor,
      features,
      tags,
      defaultAvatarId: spec.avatarPresetId ?? "sphere-indigo",
      version: "1.0.0",
      isNew: true,
      motherInheritance: {
        inheritKnowledge: !!spec.knowledgePackageId,
        inheritPersonality: false,
        inheritVoice: false,
      },
      updatePolicy: "notify",
      suggestedIntegrations: ["whatsapp", "widget"],
    },
  };
}

export async function archiveSpecialization(id: string) {
  const spec = await db.athenasSpecialization.findUnique({ where: { id } });
  if (!spec) return null;

  if (spec.publishedTemplateId) {
    await db.aITemplate.update({
      where: { id: spec.publishedTemplateId },
      data: { isPublic: false },
    });
  }

  return db.athenasSpecialization.update({
    where: { id },
    data: { status: "ARCHIVED" },
  });
}

export async function deleteSpecialization(id: string) {
  const spec = await db.athenasSpecialization.findUnique({ where: { id } });
  if (!spec) return false;
  if (spec.status === "PUBLISHED") {
    throw new Error("Arquive antes de excluir uma especialização publicada.");
  }
  await db.athenasSpecialization.delete({ where: { id } });
  return true;
}

export async function listPackagesForLab() {
  return db.knowledgePackage.findMany({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      segment: true,
      accessLevel: true,
      versions: {
        where: { status: "PUBLISHED", isPublished: true },
        take: 1,
        orderBy: { publishedAt: "desc" },
        select: { versionTag: true },
      },
    },
    orderBy: { name: "asc" },
  });
}
