import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin, logAdminAudit, getClientIp } from "@/lib/admin-access";
import { nexusCoreClient } from "@/lib/nexus-core-client";
import { enforcePrivateAdminNetwork } from "@/lib/security/require-private-admin";

export async function GET(req: NextRequest) {
  const denied = enforcePrivateAdminNetwork(req);
  if (denied) return denied;
  try {
    const session = await requireSuperAdmin();
    const { pending, stats } = await nexusCoreClient.getPendingRequests();

    return NextResponse.json({
      pending,
      stats,
      reviewedBy: session.user.id,
    });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function PATCH(req: NextRequest) {
  const denied = enforcePrivateAdminNetwork(req);
  if (denied) return denied;

  let session;
  try {
    session = await requireSuperAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { requestId, action, reviewNotes } = await req.json();
    if (!requestId || !["approve", "reject"].includes(action)) {
      return NextResponse.json({ error: "requestId e action (approve|reject) são obrigatórios." }, { status: 400 });
    }

    const result = await nexusCoreClient.reviewRequest({
      requestId,
      action,
      reviewedById: session.user.id,
      reviewNotes,
    });

    if ("error" in result && result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status ?? 400 });
    }

    await logAdminAudit({
      adminUserId: session.user.id,
      action: action === "approve" ? "NEXUS_GATEWAY_APPROVE" : "NEXUS_GATEWAY_REJECT",
      description: `Solicitação Nexus ${action === "approve" ? "aprovada" : "rejeitada"}`,
      metadata: { requestId, reviewNotes, result },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({
      success: true,
      status: result.status,
      execution: "execution" in result ? result.execution : undefined,
    });
  } catch (error) {
    console.error("[ADMIN_NEXUS_GATEWAY_REQUESTS]", error);
    return NextResponse.json({ error: "Erro ao revisar solicitação." }, { status: 500 });
  }
}
