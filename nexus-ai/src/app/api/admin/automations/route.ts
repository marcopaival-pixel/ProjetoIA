import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/admin-access";
import { getPlatformAutomationsOverview } from "@/lib/automations/overview";

export async function GET() {
  try {
    await requireSuperAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await getPlatformAutomationsOverview();
    return NextResponse.json(data);
  } catch (error) {
    console.error("[ADMIN_AUTOMATIONS_GET]", error);
    return NextResponse.json({ error: "Erro ao carregar automações." }, { status: 500 });
  }
}
