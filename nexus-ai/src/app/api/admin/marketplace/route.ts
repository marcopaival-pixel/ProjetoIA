import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/admin-access";
import { getAdminMarketplaceOverview } from "@/lib/marketplace/service";

export async function GET() {
  try {
    await requireSuperAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await getAdminMarketplaceOverview();
    return NextResponse.json(data);
  } catch (error) {
    console.error("[ADMIN_MARKETPLACE_GET]", error);
    return NextResponse.json({ error: "Erro ao carregar marketplace admin." }, { status: 500 });
  }
}
