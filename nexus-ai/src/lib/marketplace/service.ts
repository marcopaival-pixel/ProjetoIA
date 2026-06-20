import { db } from "@/lib/db";
import { filterLibraryTemplatesAsync } from "@/lib/child-ai-library/templates.server";
import { LIBRARY_CATEGORIES } from "@/lib/child-ai-library/templates";
import type { ChildAILibraryTemplate } from "@/lib/child-ai-library/types";
import { getPlanLimits } from "@/lib/plans/limits";
import type { Plan } from "@prisma/client";

export type MarketplaceCatalog = {
  templates: ChildAILibraryTemplate[];
  categories: string[];
  installedTemplateIds: string[];
  summary: {
    total: number;
    featured: number;
    fromLab: number;
    free: number;
  };
  plan: {
    name: Plan;
    maxChildAIs: number;
    currentChildAIs: number;
    canInstall: boolean;
  };
};

export async function getInstalledTemplateIds(organizationId: string): Promise<string[]> {
  const childAIs = await db.childAI.findMany({
    where: { organizationId, deletedAt: null, templateId: { not: null } },
    select: { templateId: true },
  });
  return childAIs.map((c) => c.templateId!).filter(Boolean);
}

export async function getMarketplaceCatalog(
  organizationId: string,
  filters?: { search?: string; category?: string }
): Promise<MarketplaceCatalog> {
  const [templates, installedTemplateIds, org, childAICount] = await Promise.all([
    filterLibraryTemplatesAsync({
      search: filters?.search,
      category: filters?.category,
    }),
    getInstalledTemplateIds(organizationId),
    db.organization.findUnique({
      where: { id: organizationId },
      select: { plan: true },
    }),
    db.childAI.count({ where: { organizationId, deletedAt: null } }),
  ]);

  const plan = org?.plan ?? "STARTER";
  const limits = getPlanLimits(plan);

  const dbTemplateIds = new Set(
    (
      await db.aITemplate.findMany({
        where: { isPublic: true },
        select: { id: true, integrations: true },
      })
    )
      .filter((t) => (t.integrations as Record<string, unknown> | null)?.source === "athenas-lab")
      .map((t) => t.id)
  );

  return {
    templates: templates.map((t) => ({
      ...t,
      isFromLab: dbTemplateIds.has(t.id),
    })),
    categories: ["Todos", ...LIBRARY_CATEGORIES],
    installedTemplateIds,
    summary: {
      total: templates.length,
      featured: templates.filter((t) => t.isPopular).length,
      fromLab: templates.filter((t) => dbTemplateIds.has(t.id)).length,
      free: templates.filter((t) => t.isFree !== false).length,
    },
    plan: {
      name: plan,
      maxChildAIs: limits.maxChildAIs,
      currentChildAIs: childAICount,
      canInstall: childAICount < limits.maxChildAIs,
    },
  };
}

export async function recordMarketplaceInstall(templateId: string) {
  const template = await db.aITemplate.findUnique({ where: { id: templateId } });
  if (!template) return;

  await db.aITemplate.update({
    where: { id: templateId },
    data: { installs: { increment: 1 } },
  });
}

export async function getAdminMarketplaceOverview() {
  const [dbTemplates, recentInstalls, childAIsFromTemplates, organizations] = await Promise.all([
    db.aITemplate.findMany({
      where: { isPublic: true },
      orderBy: { installs: "desc" },
      select: {
        id: true,
        name: true,
        slug: true,
        segment: true,
        installs: true,
        rating: true,
        isPublic: true,
        integrations: true,
        createdAt: true,
      },
    }),
    db.adminAuditLog.findMany({
      where: { action: "CHILD_AI_LIBRARY_INSTALL" },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        description: true,
        createdAt: true,
        metadata: true,
        organizationId: true,
      },
    }),
    db.childAI.groupBy({
      by: ["templateId"],
      where: { deletedAt: null, templateId: { not: null } },
      _count: { id: true },
    }),
    db.organization.count({ where: { isActive: true } }),
  ]);

  const labTemplates = dbTemplates.filter(
    (t) => (t.integrations as Record<string, unknown> | null)?.source === "athenas-lab"
  );

  const installsByTemplate = new Map(
    childAIsFromTemplates.map((r) => [r.templateId!, r._count.id])
  );

  const topTemplates = dbTemplates
    .slice(0, 10)
    .map((t) => ({
      id: t.id,
      name: t.name,
      segment: t.segment,
      installs: Math.max(t.installs, installsByTemplate.get(t.id) ?? 0),
      rating: t.rating,
      source:
        (t.integrations as Record<string, unknown> | null)?.source === "athenas-lab"
          ? "lab"
          : "official",
      isPublic: t.isPublic,
    }));

  return {
    summary: {
      totalListed: dbTemplates.length,
      fromLab: labTemplates.length,
      totalInstalls: dbTemplates.reduce((a, t) => a + t.installs, 0),
      activeOrganizations: organizations,
      liveDeployments: childAIsFromTemplates.reduce((a, r) => a + r._count.id, 0),
    },
    topTemplates,
    recentInstalls: recentInstalls.map((log) => ({
      id: log.id,
      description: log.description,
      createdAt: log.createdAt.toISOString(),
      templateId: (log.metadata as Record<string, unknown> | null)?.templateId as string | undefined,
      organizationId: log.organizationId,
    })),
  };
}

export function resolveInstallOptions(template: ChildAILibraryTemplate) {
  const isDbTemplate = template.id.length > 12;
  return {
    personalityId: "friendly",
    isLabTemplate: isDbTemplate,
  };
}
