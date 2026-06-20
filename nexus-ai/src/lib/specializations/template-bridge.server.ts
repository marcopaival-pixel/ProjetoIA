import "server-only";

import { db } from "@/lib/db";
import type { ChildAILibraryTemplate } from "@/lib/child-ai-library/types";
import { mapAITemplateToLibraryTemplate } from "@/lib/specializations/template-bridge";

export async function getPublishedLabTemplates(): Promise<ChildAILibraryTemplate[]> {
  const templates = await db.aITemplate.findMany({
    where: { isPublic: true },
    orderBy: { createdAt: "desc" },
  });

  return templates
    .filter((t) => {
      const meta = t.integrations as Record<string, unknown> | null;
      return meta?.source === "athenas-lab";
    })
    .map(mapAITemplateToLibraryTemplate);
}

export async function getLabTemplateById(id: string): Promise<ChildAILibraryTemplate | null> {
  const template = await db.aITemplate.findUnique({ where: { id, isPublic: true } });
  if (!template) return null;
  const meta = template.integrations as Record<string, unknown> | null;
  if (meta?.source !== "athenas-lab") return null;
  return mapAITemplateToLibraryTemplate(template);
}

export async function getKnowledgePackageIdForTemplate(
  templateId: string
): Promise<string | null> {
  const template = await db.aITemplate.findUnique({
    where: { id: templateId },
    select: { integrations: true },
  });
  if (!template) return null;
  const meta = template.integrations as Record<string, unknown> | null;
  return (meta?.knowledgePackageId as string) ?? null;
}
