import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError } from "@/lib/org";
import {
  acknowledgeExpiryNotification,
  listActiveExpiryNotifications,
  sendExpiryWarnings,
} from "@/lib/memory/expiry-warnings";

export async function GET() {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await sendExpiryWarnings({ organizationId: ctx.organizationId });
    const notifications = await listActiveExpiryNotifications(ctx.organizationId);

    return NextResponse.json({ notifications, count: notifications.length });
  } catch (error) {
    console.error("[MEMORY_NOTIFICATIONS_GET]", error);
    return NextResponse.json({ error: "Erro ao carregar avisos." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      requireOrgWrite(ctx, "memory:write");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const body = await req.json();
    const action = body.action as string | undefined;

    if (action === "scan") {
      const result = await sendExpiryWarnings({ organizationId: ctx.organizationId });
      const notifications = await listActiveExpiryNotifications(ctx.organizationId);
      return NextResponse.json({ ...result, notifications, count: notifications.length });
    }

    const memoryId = body.memoryId as string | undefined;
    if (!memoryId) {
      return NextResponse.json({ error: "memoryId é obrigatório." }, { status: 400 });
    }

    const acknowledged = await acknowledgeExpiryNotification(memoryId, ctx.organizationId);
    if (!acknowledged) {
      return NextResponse.json({ error: "Memória não encontrada." }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[MEMORY_NOTIFICATIONS_POST]", error);
    return NextResponse.json({ error: "Erro ao processar aviso." }, { status: 500 });
  }
}
