import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError } from "@/lib/org";
import { db } from "@/lib/db";
import { testLlmConnection } from "@/lib/llm/test-connection";
import type { LlmProvider } from "@prisma/client";

export async function POST(req: NextRequest) {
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
    const provider = body.llmProvider as LlmProvider | undefined;
    const model = typeof body.llmModel === "string" ? body.llmModel.trim() : undefined;
    const incomingKey = typeof body.llmApiKey === "string" ? body.llmApiKey.trim() : undefined;

    if (!provider) {
      return NextResponse.json({ error: "Selecione um provedor para testar." }, { status: 400 });
    }

    const org = await db.organization.findUnique({
      where: { id: ctx.organizationId },
      select: { llmApiKey: true },
    });

    const apiKey = incomingKey || org?.llmApiKey;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Informe a chave de API para testar a conexão." },
        { status: 400 }
      );
    }

    const result = await testLlmConnection(provider, apiKey, model);

    return NextResponse.json(result, { status: result.ok ? 200 : 422 });
  } catch (error) {
    console.error("[SETTINGS_LLM_TEST]", error);
    return NextResponse.json({ error: "Erro ao testar conexão de IA." }, { status: 500 });
  }
}
