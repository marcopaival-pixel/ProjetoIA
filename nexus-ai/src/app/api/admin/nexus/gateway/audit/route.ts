import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/admin-access";
import { nexusCoreClient } from "@/lib/nexus-core-client";
import { enforcePrivateAdminNetwork } from "@/lib/security/require-private-admin";

export async function GET(req: NextRequest) {
  const denied = enforcePrivateAdminNetwork(req);
  if (denied) return denied;
  try {
    await requireSuperAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { logs, stats } = await nexusCoreClient.getGatewayAudit(100);
    return NextResponse.json({ logs, stats });
  } catch (error) {
    console.error("[ADMIN_NEXUS_GATEWAY_AUDIT]", error);
    return NextResponse.json({ error: "Erro ao carregar auditoria." }, { status: 500 });
  }
}
