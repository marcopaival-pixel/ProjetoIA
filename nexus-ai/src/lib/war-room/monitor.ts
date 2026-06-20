import { db } from "@/lib/db";
import { subDays, subHours } from "date-fns";

export type WarRoomAlert = {
  id: string;
  severity: "info" | "warning" | "critical";
  category: string;
  message: string;
  entityType?: "organization" | "childAI" | "platform";
  entityId?: string;
  entityName?: string;
};

export type MonitoredChildAI = {
  id: string;
  name: string;
  segment: string;
  organizationId: string;
  organizationName: string;
  isActive: boolean;
  online: boolean;
  tokensLast7d: number;
  tokensPrev7d: number;
  tokenDeltaPercent: number | null;
  pendingDocuments: number;
  packageVersionTag: string | null;
  latestPublishedTag: string | null;
  packageOutdated: boolean;
};

export type WarRoomMonitoring = {
  summary: {
    onlineChildAIs: number;
    totalChildAIs: number;
    activeOrganizations: number;
    blockedOrganizations: number;
    tokensLast24h: number;
    tokensLast7d: number;
    pendingDocuments: number;
    pendingGlobalVersions: number;
    runningTrainings: number;
    failedTrainings: number;
    alertCount: number;
  };
  childAIs: MonitoredChildAI[];
  alerts: WarRoomAlert[];
  pendingTrainings: {
    type: string;
    label: string;
    count: number;
  }[];
};

export async function gatherWarRoomMonitoring(): Promise<WarRoomMonitoring> {
  const now = new Date();
  const last24h = subHours(now, 24);
  const last7d = subDays(now, 7);
  const prev7dStart = subDays(now, 14);

  const [
    childAIs,
    organizations,
    pendingDocs,
    pendingGlobalVersions,
    runningTrainings,
    failedTrainings,
    usageLast7d,
    usagePrev7d,
    usageLast24h,
    pendingDocsByOrg,
    packageVersions,
    publishedPackages,
  ] = await Promise.all([
    db.childAI.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        name: true,
        segment: true,
        isActive: true,
        organizationId: true,
        organization: { select: { name: true, isActive: true } },
        activePackageVersions: {
          take: 1,
          orderBy: { assignedAt: "desc" },
          include: { version: { select: { versionTag: true, knowledgePackageId: true } } },
        },
      },
    }),
    db.organization.findMany({
      select: { id: true, name: true, isActive: true },
    }),
    db.document.count({ where: { status: "PENDING" } }),
    db.knowledgeVersion.count({ where: { status: "PENDING_REVIEW" } }),
    db.trainingSession.count({ where: { status: "RUNNING" } }),
    db.trainingSession.count({ where: { status: "FAILED" } }),
    db.usageLog.groupBy({
      by: ["childAIId"],
      where: { createdAt: { gte: last7d }, childAIId: { not: null } },
      _sum: { tokensUsed: true },
    }),
    db.usageLog.groupBy({
      by: ["childAIId"],
      where: {
        createdAt: { gte: prev7dStart, lt: last7d },
        childAIId: { not: null },
      },
      _sum: { tokensUsed: true },
    }),
    db.usageLog.aggregate({
      where: { createdAt: { gte: last24h } },
      _sum: { tokensUsed: true },
    }),
    db.document.groupBy({
      by: ["knowledgeBaseId"],
      where: { status: "PENDING" },
      _count: { id: true },
    }),
    db.childAiPackageVersion.findMany({
      select: {
        childAIId: true,
        version: { select: { versionTag: true, knowledgePackageId: true } },
      },
    }),
    db.knowledgeVersion.findMany({
      where: { isPublished: true, status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      select: { versionTag: true, knowledgePackageId: true },
    }),
  ]);

  const kbToOrg = await db.knowledgeBase.findMany({
    where: { id: { in: pendingDocsByOrg.map((p) => p.knowledgeBaseId) } },
    select: { id: true, organizationId: true },
  });
  const pendingByOrgId = new Map<string, number>();
  for (const row of pendingDocsByOrg) {
    const kb = kbToOrg.find((k) => k.id === row.knowledgeBaseId);
    if (!kb) continue;
    pendingByOrgId.set(
      kb.organizationId,
      (pendingByOrgId.get(kb.organizationId) ?? 0) + row._count.id
    );
  }

  const latestPublishedByPackage = new Map<string, string>();
  for (const v of publishedPackages) {
    if (!latestPublishedByPackage.has(v.knowledgePackageId)) {
      latestPublishedByPackage.set(v.knowledgePackageId, v.versionTag);
    }
  }

  const usage7Map = new Map(
    usageLast7d.map((u) => [u.childAIId!, u._sum.tokensUsed ?? 0])
  );
  const usagePrevMap = new Map(
    usagePrev7d.map((u) => [u.childAIId!, u._sum.tokensUsed ?? 0])
  );
  const recentActivity = new Set(
    (
      await db.usageLog.findMany({
        where: { createdAt: { gte: last24h }, childAIId: { not: null } },
        select: { childAIId: true },
        distinct: ["childAIId"],
      })
    ).map((r) => r.childAIId!)
  );

  const packageByChild = new Map(
    packageVersions.map((p) => [p.childAIId, p.version])
  );

  const monitoredChildAIs: MonitoredChildAI[] = childAIs.map((child) => {
    const tokensLast7d = usage7Map.get(child.id) ?? 0;
    const tokensPrev7d = usagePrevMap.get(child.id) ?? 0;
    const tokenDeltaPercent =
      tokensPrev7d > 0
        ? Math.round(((tokensLast7d - tokensPrev7d) / tokensPrev7d) * 100)
        : tokensLast7d > 0
          ? 100
          : null;

    const assigned = packageByChild.get(child.id) ?? child.activePackageVersions[0]?.version;
    const latestPublished = assigned
      ? latestPublishedByPackage.get(assigned.knowledgePackageId) ?? null
      : null;

    return {
      id: child.id,
      name: child.name,
      segment: child.segment || "Geral",
      organizationId: child.organizationId,
      organizationName: child.organization.name,
      isActive: child.isActive && child.organization.isActive,
      online: child.isActive && recentActivity.has(child.id),
      tokensLast7d,
      tokensPrev7d,
      tokenDeltaPercent,
      pendingDocuments: pendingByOrgId.get(child.organizationId) ?? 0,
      packageVersionTag: assigned?.versionTag ?? null,
      latestPublishedTag: latestPublished,
      packageOutdated:
        !!assigned?.versionTag &&
        !!latestPublished &&
        assigned.versionTag !== latestPublished,
    };
  });

  const alerts: WarRoomAlert[] = [];
  const blockedOrgs = organizations.filter((o) => !o.isActive);

  for (const org of blockedOrgs) {
    alerts.push({
      id: `blocked-org-${org.id}`,
      severity: "critical",
      category: "Cliente bloqueado",
      message: `Organização "${org.name}" está inativa.`,
      entityType: "organization",
      entityId: org.id,
      entityName: org.name,
    });
  }

  for (const child of monitoredChildAIs) {
    if (!child.isActive) continue;

    if (child.tokenDeltaPercent !== null && child.tokenDeltaPercent >= 35) {
      alerts.push({
        id: `high-usage-${child.id}`,
        severity: "warning",
        category: "Consumo elevado",
        message: `${child.name}: consumo de IA +${child.tokenDeltaPercent}% vs semana anterior.`,
        entityType: "childAI",
        entityId: child.id,
        entityName: child.name,
      });
    }

    if (child.tokenDeltaPercent !== null && child.tokenDeltaPercent <= -35 && child.tokensPrev7d > 50) {
      alerts.push({
        id: `usage-drop-${child.id}`,
        severity: "warning",
        category: "Queda de uso",
        message: `${child.name}: queda de ${Math.abs(child.tokenDeltaPercent)}% no consumo.`,
        entityType: "childAI",
        entityId: child.id,
        entityName: child.name,
      });
    }

    if (child.pendingDocuments > 0) {
      alerts.push({
        id: `pending-docs-${child.id}`,
        severity: "info",
        category: "Treinamento pendente",
        message: `${child.organizationName}: ${child.pendingDocuments} documento(s) aguardando aprovação.`,
        entityType: "childAI",
        entityId: child.id,
        entityName: child.name,
      });
    }

    if (child.packageOutdated) {
      alerts.push({
        id: `outdated-pkg-${child.id}`,
        severity: "warning",
        category: "Base desatualizada",
        message: `${child.name} usa ${child.packageVersionTag}; publicado: ${child.latestPublishedTag}.`,
        entityType: "childAI",
        entityId: child.id,
        entityName: child.name,
      });
    }

    if (!child.online && child.tokensLast7d > 0) {
      alerts.push({
        id: `offline-${child.id}`,
        severity: "info",
        category: "Inativa 24h",
        message: `${child.name} sem atividade nas últimas 24 horas.`,
        entityType: "childAI",
        entityId: child.id,
        entityName: child.name,
      });
    }
  }

  if (pendingGlobalVersions > 0) {
    alerts.push({
      id: "pending-global-versions",
      severity: "warning",
      category: "Global Memory",
      message: `${pendingGlobalVersions} versão(ões) global(is) aguardando aprovação.`,
      entityType: "platform",
    });
  }

  if (failedTrainings > 0) {
    alerts.push({
      id: "failed-trainings",
      severity: "critical",
      category: "Erro de sync",
      message: `${failedTrainings} sessão(ões) de treinamento/sync falharam.`,
      entityType: "platform",
    });
  }

  const tokensLast7dTotal = [...usage7Map.values()].reduce((a, b) => a + b, 0);

  return {
    summary: {
      onlineChildAIs: monitoredChildAIs.filter((c) => c.online).length,
      totalChildAIs: monitoredChildAIs.length,
      activeOrganizations: organizations.filter((o) => o.isActive).length,
      blockedOrganizations: blockedOrgs.length,
      tokensLast24h: usageLast24h._sum.tokensUsed ?? 0,
      tokensLast7d: tokensLast7dTotal,
      pendingDocuments: pendingDocs,
      pendingGlobalVersions,
      runningTrainings,
      failedTrainings,
      alertCount: alerts.length,
    },
    childAIs: monitoredChildAIs.sort((a, b) => b.tokensLast7d - a.tokensLast7d),
    alerts: alerts.sort((a, b) => {
      const rank = { critical: 0, warning: 1, info: 2 };
      return rank[a.severity] - rank[b.severity];
    }),
    pendingTrainings: [
      ...(pendingDocs > 0 ? [{ type: "documents", label: "Documentos pendentes", count: pendingDocs }] : []),
      ...(pendingGlobalVersions > 0
        ? [{ type: "global", label: "Versões Global Memory", count: pendingGlobalVersions }]
        : []),
      ...(runningTrainings > 0
        ? [{ type: "sync", label: "Sync em andamento", count: runningTrainings }]
        : []),
    ],
  };
}
