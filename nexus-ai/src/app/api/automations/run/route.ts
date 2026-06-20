import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError } from "@/lib/org";
import { db } from "@/lib/db";
import { triggerAutomations } from "@/lib/automations/executor";
import type { AutomationTrigger } from "@/lib/automations/templates";

const VALID_TRIGGERS: AutomationTrigger[] = [
  "NEW_ENROLLMENT",
  "INVOICE_DUE",
  "ABSENCE_7_DAYS",
  "NEW_CONVERSATION",
  "CUSTOM",
];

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
    const { childAIId, trigger, context } = body;

    if (!childAIId || !trigger) {
      return NextResponse.json({ error: "childAIId e trigger são obrigatórios." }, { status: 400 });
    }

    if (!VALID_TRIGGERS.includes(trigger)) {
      return NextResponse.json({ error: "Trigger inválido." }, { status: 400 });
    }

    const childAI = await db.childAI.findFirst({
      where: { id: childAIId, organizationId: ctx.organizationId, deletedAt: null },
    });
    if (!childAI) {
      return NextResponse.json({ error: "IA Filha não encontrada." }, { status: 404 });
    }

    const results = await triggerAutomations({
      childAIId,
      organizationId: ctx.organizationId,
      trigger,
      context,
    });

    return NextResponse.json({
      results,
      executed: results.filter((r) => r.status === "success").length,
    });
  } catch (error) {
    console.error("[AUTOMATIONS_RUN]", error);
    return NextResponse.json({ error: "Erro ao executar automações." }, { status: 500 });
  }
}
