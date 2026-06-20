import { db } from "@/lib/db";
import type { IntegrationType } from "@prisma/client";
import {
  getAutomations,
  getAutomationMeta,
  TRIGGER_LABELS,
  type Automation,
} from "./templates";

const CONNECTOR_LABELS: Record<
  IntegrationType,
  { name: string; panelId: string; color: string }
> = {
  WHATSAPP: { name: "WhatsApp Business API", panelId: "wpp", color: "emerald" },
  TELEGRAM: { name: "Telegram Bot", panelId: "telegram", color: "sky" },
  INSTAGRAM: { name: "Instagram Direct", panelId: "ig", color: "pink" },
  FACEBOOK: { name: "Facebook Messenger", panelId: "facebook", color: "blue" },
  SITE_WIDGET: { name: "Widget do Site", panelId: "widget", color: "purple" },
  REST_API: { name: "REST API / CRM", panelId: "crm", color: "orange" },
  WEBHOOK: { name: "Webhooks", panelId: "webhook", color: "slate" },
  MOBILE_SDK: { name: "Mobile SDK", panelId: "mobile", color: "indigo" },
  DESKTOP: { name: "Athenas Desktop", panelId: "desktop", color: "cyan" },
};

export type PlatformAutomationFlow = Automation & {
  childAIId: string;
  childAIName: string;
  organizationId: string;
  organizationName: string;
  segment: string;
  executionCount: number;
  lastExecutedAt: string | null;
  organizationActive: boolean;
};

export type PlatformConnector = {
  id: string;
  type: IntegrationType;
  panelId: string;
  name: string;
  status: "connected" | "disconnected" | "error";
  activeCount: number;
  totalCount: number;
  organizations: number;
};

export async function getPlatformAutomationsOverview() {
  const [childAIs, integrations, organizations] = await Promise.all([
    db.childAI.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        name: true,
        segment: true,
        organizationId: true,
        config: true,
        organization: { select: { name: true, isActive: true } },
      },
    }),
    db.integration.findMany({
      select: {
        id: true,
        type: true,
        name: true,
        isActive: true,
        organizationId: true,
        lastSyncAt: true,
      },
    }),
    db.organization.count({ where: { isActive: true } }),
  ]);

  const flows: PlatformAutomationFlow[] = [];
  let totalActive = 0;
  let totalExecutions = 0;
  let totalAutomations = 0;

  for (const child of childAIs) {
    const config = (child.config as Record<string, unknown>) ?? {};
    const meta = getAutomationMeta(config);
    const automations = getAutomations(config);

    for (const auto of automations) {
      totalAutomations++;
      const execMeta = meta[auto.id];
      const executionCount = execMeta?.executionCount ?? 0;
      totalExecutions += executionCount;
      if (auto.isActive) totalActive++;

      flows.push({
        ...auto,
        childAIId: child.id,
        childAIName: child.name,
        organizationId: child.organizationId,
        organizationName: child.organization.name,
        segment: child.segment || "Geral",
        executionCount,
        lastExecutedAt: execMeta?.lastExecutedAt ?? null,
        organizationActive: child.organization.isActive,
      });
    }
  }

  const connectorMap = new Map<
    IntegrationType,
    { active: number; total: number; orgs: Set<string> }
  >();

  for (const integration of integrations) {
    const row = connectorMap.get(integration.type) ?? {
      active: 0,
      total: 0,
      orgs: new Set<string>(),
    };
    row.total++;
    if (integration.isActive) row.active++;
    row.orgs.add(integration.organizationId);
    connectorMap.set(integration.type, row);
  }

  const connectors: PlatformConnector[] = [...connectorMap.entries()].map(
    ([type, stats]) => {
      const label = CONNECTOR_LABELS[type];
      return {
        id: type.toLowerCase(),
        type,
        panelId: label.panelId,
        name: label.name,
        status:
          stats.active === 0
            ? "disconnected"
            : stats.active < stats.total
              ? "error"
              : "connected",
        activeCount: stats.active,
        totalCount: stats.total,
        organizations: stats.orgs.size,
      };
    }
  );

  flows.sort((a, b) => b.executionCount - a.executionCount);

  return {
    summary: {
      totalAutomations,
      totalActive,
      totalExecutions,
      totalChildAIs: childAIs.length,
      activeOrganizations: organizations,
      connectedIntegrations: integrations.filter((i) => i.isActive).length,
      triggerLabels: TRIGGER_LABELS,
    },
    flows,
    connectors,
  };
}
