import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/admin-access";
import { nexusCoreClient, getNexusCoreConfig } from "@/lib/nexus-core-client";
import { isNexusCoreDbIsolated } from "@/lib/db/nexus-core-db";

export async function GET() {
  try {
    await requireSuperAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const config = getNexusCoreConfig();
    const health = await nexusCoreClient.healthCheck();
    return NextResponse.json({
      config: {
        mode: config.mode,
        baseUrl: config.baseUrl,
        clusterUrls: config.clusterUrls,
      },
      health,
      dbIsolated: isNexusCoreDbIsolated(),
    });
  } catch (error) {
    console.error("[ADMIN_NEXUS_GATEWAY_HEALTH]", error);
    return NextResponse.json(
      {
        config: getNexusCoreConfig(),
        health: { status: "error", message: error instanceof Error ? error.message : "Unknown" },
      },
      { status: 503 }
    );
  }
}
