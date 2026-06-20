import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError, logAdminWriteAction } from "@/lib/org";
import { getClientIp } from "@/lib/admin-access";
import { db } from "@/lib/db";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const childAI = await db.childAI.findFirst({
      where: {
        id,
        organizationId: ctx.organizationId,
        deletedAt: null,
      },
    });

    if (!childAI) {
      return NextResponse.json({ error: "IA Filha não encontrada." }, { status: 404 });
    }

    return NextResponse.json({ data: childAI });
  } catch (error) {
    console.error("[CHILD_AI_GET_ID]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      requireOrgWrite(ctx, "ai:configure");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const { id } = await params;
    const existing = await db.childAI.findFirst({
      where: {
        id,
        organizationId: ctx.organizationId,
        deletedAt: null,
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "IA Filha não encontrada." }, { status: 404 });
    }

    const body = await req.json();
    const {
      name,
      personality,
      tone,
      primaryColor,
      greeting,
      systemPrompt,
      avatarType,
      avatarConfig,
      voiceId,
      isActive,
      config,
    } = body;

    const existingConfig =
      existing.config && typeof existing.config === "object"
        ? (existing.config as Record<string, unknown>)
        : {};

    const mergedConfig =
      greeting !== undefined
        ? { ...existingConfig, greeting }
        : config !== undefined
          ? { ...existingConfig, ...config }
          : undefined;

    const updated = await db.childAI.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(personality !== undefined && { personality }),
        ...(tone !== undefined && { tone }),
        ...(primaryColor !== undefined && { primaryColor }),
        ...(systemPrompt !== undefined && { systemPrompt }),
        ...(avatarType !== undefined && { avatarType }),
        ...(avatarConfig !== undefined && { avatarConfig }),
        ...(voiceId !== undefined && { voiceId }),
        ...(isActive !== undefined && { isActive }),
        ...(mergedConfig !== undefined && { config: mergedConfig }),
      },
    });

    await logAdminWriteAction(ctx, {
      action: "CHILD_AI_UPDATE",
      description: `IA Filha "${updated.name}" atualizada`,
      ipAddress: getClientIp(req),
      metadata: { childAIId: id },
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    console.error("[CHILD_AI_PATCH]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
