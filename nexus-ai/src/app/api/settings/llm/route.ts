import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError } from "@/lib/org";
import { db } from "@/lib/db";
import { maskApiKey } from "@/lib/llm/provider";
import { encryptAtRest, getOrgLlmApiKey } from "@/lib/secrets/vault";
import type { LlmBillingMode, LlmProvider } from "@prisma/client";

export async function GET() {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const org = await db.organization.findUnique({
      where: { id: ctx.organizationId },
      select: {
        llmBillingMode: true,
        llmProvider: true,
        llmModel: true,
        llmApiKey: true,
        aiCreditsBalance: true,
      },
    });

    if (!org) return NextResponse.json({ error: "Organização não encontrada." }, { status: 404 });

    const decryptedKey = await getOrgLlmApiKey(org.llmApiKey);

    return NextResponse.json({
      llmBillingMode: org.llmBillingMode,
      llmProvider: org.llmProvider,
      llmModel: org.llmModel,
      llmApiKeyMasked: maskApiKey(decryptedKey),
      hasCustomKey: !!org.llmApiKey,
      aiCreditsBalance: org.aiCreditsBalance,
    });
  } catch (error) {
    console.error("[SETTINGS_LLM_GET]", error);
    return NextResponse.json({ error: "Erro ao carregar configurações de IA." }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      requireOrgWrite(ctx, "settings:write");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const body = await req.json();
    const llmBillingMode = body.llmBillingMode as LlmBillingMode | undefined;
    const llmProvider = body.llmProvider as LlmProvider | null | undefined;
    const llmModel = typeof body.llmModel === "string" ? body.llmModel.trim() : undefined;
    const llmApiKey = typeof body.llmApiKey === "string" ? body.llmApiKey.trim() : undefined;

    if (llmBillingMode === "BYOK") {
      const existing = await db.organization.findUnique({
        where: { id: ctx.organizationId },
        select: { llmApiKey: true },
      });

      if (!llmProvider) {
        return NextResponse.json({ error: "Selecione um provedor para o modo BYOK." }, { status: 400 });
      }

      if (!llmApiKey && !existing?.llmApiKey) {
        return NextResponse.json({ error: "Informe a chave de API do provedor." }, { status: 400 });
      }
    }

    const updated = await db.organization.update({
      where: { id: ctx.organizationId },
      data: {
        ...(llmBillingMode ? { llmBillingMode } : {}),
        ...(llmProvider !== undefined ? { llmProvider } : {}),
        ...(llmModel !== undefined ? { llmModel: llmModel || null } : {}),
        ...(llmApiKey ? { llmApiKey: encryptAtRest(llmApiKey) } : {}),
        ...(llmBillingMode === "PLATFORM" ? { llmProvider: null, llmApiKey: null } : {}),
      },
      select: {
        llmBillingMode: true,
        llmProvider: true,
        llmModel: true,
        llmApiKey: true,
      },
    });

    return NextResponse.json({
      llmBillingMode: updated.llmBillingMode,
      llmProvider: updated.llmProvider,
      llmModel: updated.llmModel,
      llmApiKeyMasked: maskApiKey(updated.llmApiKey),
      hasCustomKey: !!updated.llmApiKey,
    });
  } catch (error) {
    console.error("[SETTINGS_LLM_PUT]", error);
    return NextResponse.json({ error: "Erro ao salvar configurações de IA." }, { status: 500 });
  }
}
