import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError, logAdminWriteAction } from "@/lib/org";
import { getClientIp } from "@/lib/admin-access";
import { db } from "@/lib/db";
import { updateMemory } from "@/lib/memory/service";
import { resolveExpiresAtFromDays } from "@/lib/memory/ttl";
import type { MemoryPriority } from "@prisma/client";

type RouteParams = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: RouteParams) {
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
    const body = await req.json();

    let expiresAt: Date | null | undefined = undefined;
    if (body.expiresInDays !== undefined) {
      const days = Number(body.expiresInDays);
      expiresAt = Number.isFinite(days) ? resolveExpiresAtFromDays(days) : null;
    }

    const memory = await updateMemory(id, ctx.organizationId, {
      title: body.title,
      content: body.content,
      category: body.category,
      tags: body.tags,
      priority: body.priority as MemoryPriority,
      expiresAt,
    });

    if (!memory) return NextResponse.json({ error: "Memória não encontrada." }, { status: 404 });

    await logAdminWriteAction(ctx, {
      action: "MEMORY_UPDATE",
      description: `Memória "${memory.title}" atualizada`,
      ipAddress: getClientIp(req),
      metadata: { memoryId: id },
    });

    return NextResponse.json({ memory });
  } catch (error) {
    console.error("[PATCH /api/memory/:id]", error);
    return NextResponse.json({ error: "Erro ao atualizar memória." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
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
    const existing = await db.memory.findFirst({
      where: { id, organizationId: ctx.organizationId },
    });
    if (!existing) return NextResponse.json({ error: "Memória não encontrada." }, { status: 404 });

    await db.memory.delete({ where: { id } });

    await logAdminWriteAction(ctx, {
      action: "MEMORY_DELETE",
      description: `Memória "${existing.title}" excluída`,
      ipAddress: getClientIp(req),
      metadata: { memoryId: id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[DELETE /api/memory/:id]", error);
    return NextResponse.json({ error: "Erro ao excluir memória." }, { status: 500 });
  }
}
