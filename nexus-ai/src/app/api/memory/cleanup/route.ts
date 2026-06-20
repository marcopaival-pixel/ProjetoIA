import { NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError } from "@/lib/org";
import { purgeExpiredMemories } from "@/lib/memory/cleanup";

/** Limpeza manual das memórias expiradas da organização (útil para testes e manutenção). */
export async function POST() {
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

    const result = await purgeExpiredMemories({ organizationId: ctx.organizationId });

    return NextResponse.json({
      success: true,
      message:
        result.deletedCount > 0
          ? `${result.deletedCount} memória(s) expirada(s) removida(s).`
          : "Nenhuma memória expirada encontrada.",
      ...result,
    });
  } catch (error) {
    console.error("[MEMORY_CLEANUP]", error);
    return NextResponse.json({ error: "Erro ao limpar memórias expiradas." }, { status: 500 });
  }
}
