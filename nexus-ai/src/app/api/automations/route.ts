import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError, logAdminWriteAction } from "@/lib/org";
import { getClientIp } from "@/lib/admin-access";
import { db } from "@/lib/db";
import { getAutomations, DEFAULT_AUTOMATIONS, getAutomationMeta, type Automation } from "@/lib/automations/templates";

export async function GET(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const childAIId = searchParams.get("childAIId");
    if (!childAIId) {
      return NextResponse.json({ error: "childAIId é obrigatório." }, { status: 400 });
    }

    const childAI = await db.childAI.findFirst({
      where: { id: childAIId, organizationId: ctx.organizationId, deletedAt: null },
    });
    if (!childAI) {
      return NextResponse.json({ error: "IA Filha não encontrada." }, { status: 404 });
    }

    const config = (childAI.config as Record<string, unknown>) ?? {};
    const automations = getAutomations(config);

    return NextResponse.json({
      automations: automations.map((a) => ({
        ...a,
        executionCount: getAutomationMeta(config)[a.id]?.executionCount ?? 0,
        lastExecutedAt: getAutomationMeta(config)[a.id]?.lastExecutedAt ?? null,
      })),
      activeCount: automations.filter((a) => a.isActive).length,
    });
  } catch (error) {
    console.error("[AUTOMATIONS_GET]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      requireOrgWrite(ctx, "automations:write");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const body = await req.json();
    const { childAIId, automation } = body;
    if (!childAIId || !automation) {
      return NextResponse.json({ error: "Parâmetros inválidos." }, { status: 400 });
    }

    const childAI = await db.childAI.findFirst({
      where: { id: childAIId, organizationId: ctx.organizationId, deletedAt: null },
    });
    if (!childAI) {
      return NextResponse.json({ error: "IA Filha não encontrada." }, { status: 404 });
    }

    const config = (childAI.config as Record<string, unknown>) ?? {};
    const existing = getAutomations(config);

    const newAutomation: Automation = {
      id: automation.id ?? `auto-${Date.now()}`,
      name: automation.name,
      trigger: automation.trigger,
      triggerLabel: automation.triggerLabel ?? automation.trigger,
      action: automation.action ?? "Enviar mensagem",
      message: automation.message,
      isActive: automation.isActive ?? true,
      channel: automation.channel ?? "WhatsApp",
      createdAt: new Date().toISOString(),
    };

    const automations = [...existing, newAutomation];

    await db.childAI.update({
      where: { id: childAIId },
      data: { config: { ...config, automations } },
    });

    await logAdminWriteAction(ctx, {
      action: "AUTOMATION_CREATE",
      description: `Automação "${newAutomation.name}" criada`,
      ipAddress: getClientIp(req),
      metadata: { childAIId, automationId: newAutomation.id },
    });

    return NextResponse.json({ automation: newAutomation }, { status: 201 });
  } catch (error) {
    console.error("[AUTOMATIONS_POST]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      requireOrgWrite(ctx, "automations:write");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const { childAIId, automationId, updates } = await req.json();
    if (!childAIId || !automationId) {
      return NextResponse.json({ error: "Parâmetros inválidos." }, { status: 400 });
    }

    const childAI = await db.childAI.findFirst({
      where: { id: childAIId, organizationId: ctx.organizationId, deletedAt: null },
    });
    if (!childAI) {
      return NextResponse.json({ error: "IA Filha não encontrada." }, { status: 404 });
    }

    const config = (childAI.config as Record<string, unknown>) ?? {};
    let automations = getAutomations(config);

    automations = automations.map((a) =>
      a.id === automationId ? { ...a, ...updates } : a
    );

    await db.childAI.update({
      where: { id: childAIId },
      data: { config: { ...config, automations } },
    });

    await logAdminWriteAction(ctx, {
      action: "AUTOMATION_UPDATE",
      description: `Automação "${automationId}" atualizada`,
      ipAddress: getClientIp(req),
      metadata: { childAIId, automationId },
    });

    return NextResponse.json({ automations });
  } catch (error) {
    console.error("[AUTOMATIONS_PATCH]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      requireOrgWrite(ctx, "automations:write");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const { searchParams } = new URL(req.url);
    const childAIId = searchParams.get("childAIId");
    const automationId = searchParams.get("automationId");

    if (!childAIId || !automationId) {
      return NextResponse.json({ error: "Parâmetros inválidos." }, { status: 400 });
    }

    const childAI = await db.childAI.findFirst({
      where: { id: childAIId, organizationId: ctx.organizationId, deletedAt: null },
    });
    if (!childAI) {
      return NextResponse.json({ error: "IA Filha não encontrada." }, { status: 404 });
    }

    const config = (childAI.config as Record<string, unknown>) ?? {};
    const automations = getAutomations(config).filter((a) => a.id !== automationId);

    await db.childAI.update({
      where: { id: childAIId },
      data: { config: { ...config, automations: automations.length ? automations : DEFAULT_AUTOMATIONS } },
    });

    await logAdminWriteAction(ctx, {
      action: "AUTOMATION_DELETE",
      description: `Automação "${automationId}" removida`,
      ipAddress: getClientIp(req),
      metadata: { childAIId, automationId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[AUTOMATIONS_DELETE]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
