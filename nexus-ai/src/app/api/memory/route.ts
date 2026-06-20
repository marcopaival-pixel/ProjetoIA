import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError, logAdminWriteAction } from "@/lib/org";
import { getClientIp } from "@/lib/admin-access";
import { db } from "@/lib/db";
import { createMemory } from "@/lib/memory/service";
import { resolveExpiresAtFromDays } from "@/lib/memory/ttl";
import { MEMORY_CATEGORIES } from "@/lib/memory/categories";
import type { MemoryPriority, MemorySource } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const search = searchParams.get("search");
    const source = searchParams.get("source") as MemorySource | null;

    const memories = await db.memory.findMany({
      where: {
        organizationId: ctx.organizationId,
        mergedIntoId: null,
        AND: [
          { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
          ...(category && category !== "Todos" ? [{ category }] : []),
          ...(source ? [{ source }] : []),
          ...(search
            ? [
                {
                  OR: [
                    { title: { contains: search, mode: "insensitive" as const } },
                    { content: { contains: search, mode: "insensitive" as const } },
                  ],
                },
              ]
            : []),
        ],
      },
      orderBy: [{ priority: "desc" }, { updatedAt: "desc" }],
      take: 200,
    });

    return NextResponse.json({
      memories: memories.map((memory) => ({
        ...memory,
        knowledgeLayer: "operacional",
      })),
      categories: MEMORY_CATEGORIES,
    });
  } catch (error) {
    console.error("[GET /api/memory]", error);
    return NextResponse.json({ error: "Erro ao listar memórias." }, { status: 500 });
  }
}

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

    const body = await req.json();
    const { category, title, content, tags, priority, source, type, childAIId, expiresInDays } = body;

    if (!title?.trim() || !content?.trim()) {
      return NextResponse.json({ error: "Título e conteúdo são obrigatórios." }, { status: 400 });
    }

    let expiresAt: Date | null = null;
    if (typeof expiresInDays === "number" && expiresInDays > 0) {
      expiresAt = resolveExpiresAtFromDays(expiresInDays);
    }

    const memory = await createMemory({
      organizationId: ctx.organizationId,
      motherAIId: null,
      childAIId: childAIId ?? ctx.childAIId ?? null,
      category,
      title,
      content,
      tags: tags ?? [],
      priority: (priority as MemoryPriority) ?? "NORMAL",
      source: (source as MemorySource) ?? "MANUAL",
      type,
      expiresAt,
    });

    await logAdminWriteAction(ctx, {
      action: "MEMORY_CREATE",
      description: `Memória "${title}" criada`,
      ipAddress: getClientIp(req),
      metadata: { memoryId: memory.id, childAIId: childAIId ?? ctx.childAIId ?? null },
    });

    return NextResponse.json({ memory }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/memory]", error);
    return NextResponse.json({ error: "Erro ao salvar memória." }, { status: 500 });
  }
}
