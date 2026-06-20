import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError, logAdminWriteAction } from "@/lib/org";
import { getClientIp } from "@/lib/admin-access";
import { assertNotSensitiveAdminAction, createsApiCredentials } from "@/lib/admin-access-policy";
import { db } from "@/lib/db";
import type { IntegrationType, Prisma } from "@prisma/client";
import { randomBytes } from "crypto";

const TYPE_MAP: Record<string, IntegrationType> = {
  whatsapp: "WHATSAPP",
  telegram: "TELEGRAM",
  instagram: "INSTAGRAM",
  facebook: "FACEBOOK",
  widget: "SITE_WIDGET",
  rest_api: "REST_API",
  webhook: "WEBHOOK",
  crm: "REST_API",
  mobile: "MOBILE_SDK",
};

const REVERSE_MAP: Partial<Record<IntegrationType, string>> = {
  WHATSAPP: "whatsapp",
  TELEGRAM: "telegram",
  INSTAGRAM: "instagram",
  FACEBOOK: "facebook",
  SITE_WIDGET: "widget",
  REST_API: "rest_api",
  WEBHOOK: "webhook",
  MOBILE_SDK: "mobile",
};

export async function GET() {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const integrations = await db.integration.findMany({
      where: { organizationId: ctx.organizationId },
      orderBy: { createdAt: "desc" },
    });

    const channelStats = await db.usageLog.groupBy({
      by: ["channel"],
      where: {
        organizationId: ctx.organizationId,
        type: "CHAT",
      },
      _count: { id: true },
    });

    return NextResponse.json({
      integrations: integrations.map((i) => ({
        id: i.id,
        type: i.type,
        panelId: (i.config as Record<string, unknown>)?.panelId as string ?? REVERSE_MAP[i.type] ?? i.type.toLowerCase(),
        name: i.name,
        config: i.config,
        isActive: i.isActive,
        lastSyncAt: i.lastSyncAt,
        createdAt: i.createdAt,
      })),
      stats: {
        totalMessages: channelStats.reduce((a, c) => a + c._count.id, 0),
        byChannel: channelStats.map((c) => ({
          channel: c.channel ?? "WEB",
          count: c._count.id,
        })),
      },
    });
  } catch (error) {
    console.error("[INTEGRATIONS_GET]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      requireOrgWrite(ctx, "integrations:write");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const { panelId, name, config, childAIId } = await req.json();
    const type = TYPE_MAP[panelId];
    if (!type) {
      return NextResponse.json({ error: "Tipo de integração inválido." }, { status: 400 });
    }

    if (createsApiCredentials(panelId, config)) {
      try {
        assertNotSensitiveAdminAction(ctx, "API_KEY_CREATE");
      } catch (e) {
        if (isOrgWriteError(e)) {
          return NextResponse.json({ error: e.message }, { status: 403 });
        }
        throw e;
      }
    }

    const existing = await db.integration.findFirst({
      where: { organizationId: ctx.organizationId, type, name: name ?? panelId },
    });
    if (existing) {
      return NextResponse.json({ error: "Integração já configurada." }, { status: 409 });
    }

    const defaultConfig: Record<string, unknown> = {
      childAIId: childAIId ?? null,
      panelId,
      ...config,
    };

    if (panelId === "rest_api" || panelId === "crm") {
      defaultConfig.apiKey = `nxai_${randomBytes(24).toString("hex")}`;
    }
    if (panelId === "widget") {
      defaultConfig.widgetKey = `nxai_widget_${randomBytes(16).toString("hex")}`;
      defaultConfig.position = "bottom-right";
    }
    if (panelId === "webhook") {
      defaultConfig.events = config?.events ?? ["conversation.started", "message.received"];
    }

    const integration = await db.integration.create({
      data: {
        organizationId: ctx.organizationId,
        type,
        name: name ?? panelId,
        config: defaultConfig as Prisma.InputJsonValue,
        isActive: true,
      },
    });

    await logAdminWriteAction(ctx, {
      action: "INTEGRATION_CREATE",
      description: `Integração "${name ?? panelId}" criada`,
      ipAddress: getClientIp(req),
      metadata: { integrationId: integration.id, type, panelId },
    });

    return NextResponse.json({ integration }, { status: 201 });
  } catch (error) {
    console.error("[INTEGRATIONS_POST]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      requireOrgWrite(ctx, "integrations:write");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const { integrationId, config, isActive, name } = await req.json();

    if (config && createsApiCredentials("", config as Record<string, unknown>)) {
      try {
        assertNotSensitiveAdminAction(ctx, "API_KEY_CREATE");
      } catch (e) {
        if (isOrgWriteError(e)) {
          return NextResponse.json({ error: e.message }, { status: 403 });
        }
        throw e;
      }
    }

    const existing = await db.integration.findFirst({
      where: { id: integrationId, organizationId: ctx.organizationId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Integração não encontrada." }, { status: 404 });
    }

    const updated = await db.integration.update({
      where: { id: integrationId },
      data: {
        ...(config !== undefined && {
          config: { ...(existing.config as object), ...config },
        }),
        ...(isActive !== undefined && { isActive }),
        ...(name !== undefined && { name }),
        lastSyncAt: new Date(),
      },
    });

    await logAdminWriteAction(ctx, {
      action: "INTEGRATION_UPDATE",
      description: `Integração "${updated.name}" atualizada`,
      ipAddress: getClientIp(req),
      metadata: { integrationId: updated.id, type: updated.type },
    });

    return NextResponse.json({ integration: updated });
  } catch (error) {
    console.error("[INTEGRATIONS_PATCH]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      requireOrgWrite(ctx, "integrations:write");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const { searchParams } = new URL(req.url);
    const integrationId = searchParams.get("id");
    if (!integrationId) {
      return NextResponse.json({ error: "id é obrigatório." }, { status: 400 });
    }

    const existing = await db.integration.findFirst({
      where: { id: integrationId, organizationId: ctx.organizationId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Integração não encontrada." }, { status: 404 });
    }

    await db.integration.delete({ where: { id: integrationId } });

    await logAdminWriteAction(ctx, {
      action: "INTEGRATION_DELETE",
      description: `Integração "${existing.name}" removida`,
      ipAddress: getClientIp(req),
      metadata: { integrationId: existing.id, type: existing.type },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[INTEGRATIONS_DELETE]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
