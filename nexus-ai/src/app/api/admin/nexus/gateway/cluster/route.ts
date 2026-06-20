import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/admin-access";
import { nexusCoreClient, getNexusCoreConfig } from "@/lib/nexus-core-client";
import { enforcePrivateAdminNetwork } from "@/lib/security/require-private-admin";
import { isNexusCoreDbIsolated } from "@/lib/db/nexus-core-db";

export async function GET(req: NextRequest) {
  const denied = enforcePrivateAdminNetwork(req);
  if (denied) return denied;

  try {
    await requireSuperAdmin();
    const force = req.nextUrl.searchParams.get("force") === "1";
    const cluster = await nexusCoreClient.getClusterStatus(force);
    const config = getNexusCoreConfig();

    return NextResponse.json({
      config: {
        mode: config.mode,
        baseUrl: config.baseUrl,
        clusterUrls: config.clusterUrls,
        nodeId: config.nodeId,
      },
      dbIsolated: isNexusCoreDbIsolated(),
      ...cluster,
    });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
