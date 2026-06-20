import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError, logAdminWriteAction } from "@/lib/org";
import { getClientIp } from "@/lib/admin-access";
import { db } from "@/lib/db";
import {
  getTrackForSegment,
  initProgress,
  computeProgressPercent,
  type UniversityProgress,
} from "@/lib/university/modules";

export async function GET(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const childAIId = searchParams.get("childAIId");
    if (!childAIId) {
      return NextResponse.json({ error: "childAIId é obrigatório." }, { status: 400 });
    }

    const childAI = await db.childAI.findFirst({
      where: { id: childAIId, organizationId: ctx.organizationId, deletedAt: null },
    });
    if (!childAI) {
      return NextResponse.json({ error: "IA Filha não encontrada." }, { status: 404 });
    }

    const track = getTrackForSegment(childAI.segment);
    const config = (childAI.config as Record<string, unknown>) ?? {};
    let progress = config.university as UniversityProgress | undefined;

    if (!progress || progress.trackId !== track.id) {
      progress = initProgress(track);
    }

    return NextResponse.json({
      childAI: { id: childAI.id, name: childAI.name, segment: childAI.segment },
      track,
      progress,
      percentComplete: computeProgressPercent(progress, track),
    });
  } catch (error) {
    console.error("[UNIVERSITY_GET]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      requireOrgWrite(ctx, "university:write");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const { childAIId, moduleId, completed } = await req.json();
    if (!childAIId || !moduleId) {
      return NextResponse.json({ error: "childAIId e moduleId são obrigatórios." }, { status: 400 });
    }

    const childAI = await db.childAI.findFirst({
      where: { id: childAIId, organizationId: ctx.organizationId, deletedAt: null },
    });
    if (!childAI) {
      return NextResponse.json({ error: "IA Filha não encontrada." }, { status: 404 });
    }

    const track = getTrackForSegment(childAI.segment);
    const config = (childAI.config as Record<string, unknown>) ?? {};
    let progress = (config.university as UniversityProgress) ?? initProgress(track);

    if (progress.trackId !== track.id) {
      progress = initProgress(track);
    }

    progress.modules = progress.modules.map((m) =>
      m.moduleId === moduleId
        ? { ...m, completed: completed ?? true, completedAt: new Date().toISOString() }
        : m
    );
    progress.lastActivityAt = new Date().toISOString();

    const updated = await db.childAI.update({
      where: { id: childAIId },
      data: {
        config: { ...config, university: progress },
      },
    });

    await logAdminWriteAction(ctx, {
      action: "UNIVERSITY_UPDATE",
      description: `Progresso da universidade atualizado no módulo "${moduleId}"`,
      ipAddress: getClientIp(req),
      metadata: { childAIId, moduleId, completed: completed ?? true },
    });

    return NextResponse.json({
      progress,
      percentComplete: computeProgressPercent(progress, track),
      childAI: { id: updated.id, name: updated.name },
    });
  } catch (error) {
    console.error("[UNIVERSITY_PATCH]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
