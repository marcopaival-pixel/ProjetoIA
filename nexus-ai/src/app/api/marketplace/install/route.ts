import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError, logAdminWriteAction } from "@/lib/org";
import { getClientIp } from "@/lib/admin-access";
import { getLibraryTemplateAsync } from "@/lib/child-ai-library/templates.server";
import { createChildAIFromLibrary } from "@/lib/child-ai-library/create";
import { db } from "@/lib/db";
import { getPlanLimits } from "@/lib/plans/limits";
import { recordMarketplaceInstall } from "@/lib/marketplace/service";
import { getKnowledgePackageIdForTemplate } from "@/lib/specializations/template-bridge.server";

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

    const { templateId } = await req.json();
    const template = await getLibraryTemplateAsync(templateId);
    if (!template) {
      return NextResponse.json({ error: "Modelo não encontrado na biblioteca." }, { status: 404 });
    }

    const org = await db.organization.findUnique({
      where: { id: ctx.organizationId },
      select: { plan: true },
    });
    const childAICount = await db.childAI.count({
      where: { organizationId: ctx.organizationId, deletedAt: null },
    });
    const limits = getPlanLimits(org?.plan ?? "STARTER");
    if (childAICount >= limits.maxChildAIs) {
      return NextResponse.json(
        { error: "Limite de IAs Filhas do seu plano foi atingido. Faça upgrade para instalar mais." },
        { status: 403 }
      );
    }

    const existingByTemplate = await db.childAI.findFirst({
      where: {
        organizationId: ctx.organizationId,
        templateId: template.id,
        deletedAt: null,
      },
    });
    if (existingByTemplate) {
      return NextResponse.json({ error: "Este modelo já foi instalado." }, { status: 409 });
    }

    const slug = template.slug;

    const existing = await db.childAI.findFirst({
      where: { organizationId: ctx.organizationId, slug, deletedAt: null },
    });
    if (existing) {
      return NextResponse.json({ error: "Já existe uma IA com este identificador." }, { status: 409 });
    }

    const dbTemplate = await db.aITemplate.findUnique({
      where: { id: template.id },
      select: { integrations: true },
    });
    const meta = (dbTemplate?.integrations as Record<string, unknown>) ?? {};
    const personalityId = (meta.personalityPresetId as string) ?? "friendly";

    const { childAI } = await createChildAIFromLibrary(
      ctx.organizationId,
      {
        templateId: template.id,
        name: template.name,
        avatarId: (meta.defaultAvatarId as string) ?? template.defaultAvatarId,
        personalityId,
        primaryColor: template.color,
        accentColor: template.accentColor,
        integrations: template.suggestedIntegrations,
        inheritMotherAI: {
          knowledge:
            template.motherInheritance.inheritKnowledge || !!(await getKnowledgePackageIdForTemplate(template.id)),
          personality: template.motherInheritance.inheritPersonality,
          voice: template.motherInheritance.inheritVoice,
        },
        updatePolicy: template.updatePolicy,
      },
      ctx.userId
    );

    await recordMarketplaceInstall(template.id);

    await logAdminWriteAction(ctx, {
      action: "CHILD_AI_LIBRARY_INSTALL",
      description: `IA "${template.name}" instalada da biblioteca treinada`,
      ipAddress: getClientIp(req),
      metadata: { templateId, childAIId: childAI.id },
    });

    return NextResponse.json({ data: childAI }, { status: 201 });
  } catch (error) {
    console.error("[MARKETPLACE_INSTALL]", error);
    return NextResponse.json({ error: "Erro ao instalar IA da biblioteca." }, { status: 500 });
  }
}
