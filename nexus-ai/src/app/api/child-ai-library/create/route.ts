import { NextRequest, NextResponse } from "next/server";
import {
  getOrgContext,
  requireOrgWrite,
  isOrgWriteError,
  logAdminWriteAction,
} from "@/lib/org";
import { getClientIp } from "@/lib/admin-access";
import { createChildAIFromLibrary } from "@/lib/child-ai-library/create";
import type { CreateChildAIFromLibraryInput } from "@/lib/child-ai-library/types";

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

    const body = (await req.json()) as CreateChildAIFromLibraryInput;

    if (!body.templateId || !body.name?.trim() || !body.avatarId || !body.personalityId) {
      return NextResponse.json(
        { error: "templateId, name, avatarId e personalityId são obrigatórios." },
        { status: 400 }
      );
    }

    const { childAI, template } = await createChildAIFromLibrary(
      ctx.organizationId,
      body,
      ctx.userId
    );

    await logAdminWriteAction(ctx, {
      action: "CHILD_AI_LIBRARY_CREATE",
      description: `IA Filha "${body.name}" criada da biblioteca (${template.name} v${template.version})`,
      ipAddress: getClientIp(req),
      metadata: {
        templateId: template.id,
        templateVersion: template.version,
        childAIId: childAI.id,
        inheritMotherAI: body.inheritMotherAI,
        updatePolicy: body.updatePolicy,
        integrations: body.integrations,
      },
    });

    return NextResponse.json({ data: childAI }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao criar IA da biblioteca.";
    const status = message.includes("Já existe") ? 409 : 500;
    console.error("[CHILD_AI_LIBRARY_CREATE]", error);
    return NextResponse.json({ error: message }, { status });
  }
}
