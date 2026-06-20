import { NextRequest, NextResponse } from "next/server";
import { getOrgContext } from "@/lib/org";
import { getMarketplaceCatalog } from "@/lib/marketplace/service";

export async function GET(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") ?? undefined;
    const category = searchParams.get("category") ?? undefined;

    const catalog = await getMarketplaceCatalog(ctx.organizationId, { search, category });

    return NextResponse.json(catalog);
  } catch (error) {
    console.error("[MARKETPLACE_GET]", error);
    return NextResponse.json({ error: "Erro ao carregar marketplace." }, { status: 500 });
  }
}
