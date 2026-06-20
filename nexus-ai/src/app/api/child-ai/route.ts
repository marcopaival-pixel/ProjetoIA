import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError, logAdminWriteAction } from "@/lib/org";
import { getClientIp } from "@/lib/admin-access";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const childrenAIs = await db.childAI.findMany({
      where: {
        organizationId: ctx.organizationId,
        isActive: true,
        deletedAt: null
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    return NextResponse.json({ data: childrenAIs });
  } catch (error) {
    console.error("[CHILD_AI_GET]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      requireOrgWrite(ctx, "ai:create");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const body = await req.json();
    const { name, systemPrompt, color, avatarConfig, voiceId, model, segment } = body;

    if (!name || !systemPrompt) {
      return NextResponse.json({ error: "Name and System Prompt are required" }, { status: 400 });
    }

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    const newChildAI = await db.childAI.create({
      data: {
        organizationId: ctx.organizationId,
        name,
        slug,
        systemPrompt,
        primaryColor: color || "#6366f1",
        avatarConfig: avatarConfig || null,
        voiceId: voiceId || null,
        model: model || "gpt-4o",
        segment: segment || "Assistente"
      }
    });

    await logAdminWriteAction(ctx, {
      action: "CHILD_AI_CREATE",
      description: `IA Filha "${name}" criada`,
      ipAddress: getClientIp(req),
      metadata: { childAIId: newChildAI.id, name },
    });

    return NextResponse.json({ data: newChildAI }, { status: 201 });
  } catch (error) {
    console.error("[CHILD_AI_POST]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
