import { NextRequest, NextResponse } from "next/server";
import { filterLibraryTemplatesAsync } from "@/lib/child-ai-library/templates.server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") ?? undefined;
  const category = searchParams.get("category") ?? "Todos";

  const templates = await filterLibraryTemplatesAsync({ search, category });

  return NextResponse.json({
    data: templates,
    meta: { total: templates.length, category },
  });
}
