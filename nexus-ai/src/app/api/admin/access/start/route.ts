import { NextResponse } from "next/server";
import {
  getClientIp,
  requireSuperAdmin,
  startAdminAccess,
} from "@/lib/admin-access";
import type { AdminAccessMode } from "@prisma/client";

export async function POST(req: Request) {
  let session;
  try {
    session = await requireSuperAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const organizationId = body.organizationId as string | undefined;
  const mode = body.mode as AdminAccessMode | undefined;
  const reason = typeof body.reason === "string" ? body.reason : undefined;

  if (!organizationId || !mode || !["VIEW", "MAINTENANCE"].includes(mode)) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const accessSession = await startAdminAccess({
      adminUserId: session.user.id,
      organizationId,
      mode,
      reason,
      ipAddress: getClientIp(req),
      userAgent: req.headers.get("user-agent") ?? undefined,
    });

    return NextResponse.json({
      sessionId: accessSession.id,
      organizationId: accessSession.organizationId,
      organizationName: accessSession.organization.name,
      mode: accessSession.mode,
      startedAt: accessSession.startedAt.toISOString(),
    });
  } catch (error) {
    console.error("[ADMIN_ACCESS_START]", error);
    const message = error instanceof Error ? error.message : "UNKNOWN";
    if (message === "ORG_NOT_FOUND") {
      return NextResponse.json({ error: "Cliente não encontrado" }, { status: 404 });
    }
    if (message === "ORG_INACTIVE") {
      return NextResponse.json({ error: "Cliente inativo" }, { status: 403 });
    }
    if (message === "REASON_REQUIRED") {
      return NextResponse.json(
        { error: "Informe o motivo da manutenção (mínimo 10 caracteres)" },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: "Erro ao iniciar acesso" }, { status: 500 });
  }
}
