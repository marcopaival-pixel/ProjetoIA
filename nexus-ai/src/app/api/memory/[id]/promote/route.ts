import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError, logAdminWriteAction } from "@/lib/org";
import { getClientIp } from "@/lib/admin-access";
import {
  MemoryPromotionError,
  promoteMemoryToCompanyKnowledge,
} from "@/lib/memory/promote";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      requireOrgWrite(ctx, "memory:write");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const { id } = await params;

    const result = await promoteMemoryToCompanyKnowledge(id, ctx.organizationId, ctx.userId);

    await logAdminWriteAction(ctx, {
      action: "MEMORY_PROMOTE",
      description: `Memória promovida para Camada 2: "${result.documentName}"`,
      ipAddress: getClientIp(req),
      metadata: {
        memoryId: id,
        documentId: result.documentId,
        status: result.status,
        validation: result.validation.recommendation,
      },
    });

    return NextResponse.json({
      success: true,
      message:
        result.status === "INDEXED"
          ? "Conteúdo promovido e indexado na Camada Empresa."
          : "Conteúdo enviado para aprovação na Camada Empresa (IA Mãe recomendou revisão).",
      ...result,
    });
  } catch (error) {
    if (error instanceof MemoryPromotionError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    console.error("[MEMORY_PROMOTE]", error);
    return NextResponse.json({ error: "Erro ao promover memória." }, { status: 500 });
  }
}
