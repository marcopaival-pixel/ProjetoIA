import { NextRequest, NextResponse } from "next/server";
import { getLibraryTemplateAsync } from "@/lib/child-ai-library/templates.server";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const template = await getLibraryTemplateAsync(id);

  if (!template) {
    return NextResponse.json({ error: "Modelo não encontrado." }, { status: 404 });
  }

  return NextResponse.json({ data: template });
}
