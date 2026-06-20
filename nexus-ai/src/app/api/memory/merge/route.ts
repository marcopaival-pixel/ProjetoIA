import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError, logAdminWriteAction } from "@/lib/org";
import { getClientIp } from "@/lib/admin-access";
import { mergeMemories } from "@/lib/memory/service";

export async function POST(req: NextRequest) {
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

    const { targetId, sourceIds } = await req.json();
    if (!targetId || !Array.isArray(sourceIds) || sourceIds.length === 0) {
      return NextResponse.json({ error: "targetId e sourceIds são obrigatórios." }, { status: 400 });
    }

    const memory = await mergeMemories(ctx.organizationId, targetId, sourceIds);
    if (!memory) {
      return NextResponse.json({ error: "Memória alvo não encontrada." }, { status: 404 });
    }

    await logAdminWriteAction(ctx, {
      action: "MEMORY_MERGE",
      description: `${sourceIds.length} memória(s) mesclada(s) em "${memory.title}"`,
      ipAddress: getClientIp(req),
      metadata: { targetId, sourceIds },
    });

    return NextResponse.json({ memory });
  } catch (error) {
    console.error("[POST /api/memory/merge]", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erro ao mesclar memórias." },
      { status: 500 }
    );
  }
}
