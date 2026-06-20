import type { AITemplate } from "@prisma/client";
import type { ChildAILibraryCategory, ChildAILibraryTemplate } from "@/lib/child-ai-library/types";

const CATEGORY_BY_SEGMENT: Record<string, ChildAILibraryCategory> = {
  Academia: "Academia & Fitness",
  Clínica: "Saúde & Clínicas",
  Imobiliária: "Imóveis",
  Restaurante: "Restaurantes & Delivery",
  Jurídico: "Jurídico",
};

function mapCategory(segment: string): ChildAILibraryCategory {
  for (const [key, value] of Object.entries(CATEGORY_BY_SEGMENT)) {
    if (segment.toLowerCase().includes(key.toLowerCase())) return value;
  }
  return "Tecnologia";
}

export function mapAITemplateToLibraryTemplate(template: AITemplate): ChildAILibraryTemplate {
  const meta = (template.integrations as Record<string, unknown>) ?? {};
  const features = (meta.features as string[]) ?? [];
  const tags = (meta.tags as string[]) ?? [];
  const motherInheritance = (meta.motherInheritance as ChildAILibraryTemplate["motherInheritance"]) ?? {
    inheritKnowledge: !!meta.knowledgePackageId,
    inheritPersonality: false,
    inheritVoice: false,
  };

  return {
    id: template.id,
    name: template.name,
    slug: template.slug,
    segment: template.segment,
    category: mapCategory(template.segment),
    description: template.description.slice(0, 200),
    longDescription: template.description,
    icon: template.icon ?? "✨",
    color: template.primaryColor,
    accentColor: (meta.accentColor as string) ?? "#8b5cf6",
    systemPrompt: template.systemPrompt,
    personality: template.personality,
    tone: (meta.tone as string) ?? "formal",
    features,
    tags,
    suggestedIntegrations: (meta.suggestedIntegrations as string[]) ?? ["whatsapp", "widget"],
    defaultAvatarId: (meta.defaultAvatarId as string) ?? "sphere-indigo",
    version: (meta.version as string) ?? "1.0.0",
    rating: template.rating || 5,
    installs: template.installs,
    isNew: true,
    isFree: true,
    motherInheritance,
    updatePolicy: (meta.updatePolicy as ChildAILibraryTemplate["updatePolicy"]) ?? "notify",
    faq: (template.faq as ChildAILibraryTemplate["faq"]) ?? [],
  };
}
