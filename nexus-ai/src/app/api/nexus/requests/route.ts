import { NextRequest, NextResponse } from "next/server";
import { getOrgContext } from "@/lib/org";
import { getClientIp } from "@/lib/admin-access";
import { getPlanLimits } from "@/lib/plans/limits";
import { db } from "@/lib/db";
import { nexusCoreClient } from "@/lib/nexus-core-client";
import type { NexusRequestType } from "@prisma/client";

/**
 * Compatibilidade com o modal "Solicitar à Nexus".
 * Encaminha via Gateway → Nexus Core Service.
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const organization = await db.organization.findUnique({
      where: { id: ctx.organizationId },
      select: { plan: true },
    });
    if (!organization) {
      return NextResponse.json({ error: "Organização não encontrada." }, { status: 404 });
    }

    const limits = getPlanLimits(organization.plan);
    if (!limits.canRequestNexus) {
      return NextResponse.json(
        { error: "O seu plano atual não permite solicitações diretas à Nexus. Faça upgrade." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { type, childAIId, payload } = body as {
      type: NexusRequestType;
      childAIId?: string;
      payload?: { description?: string };
    };

    const result = await nexusCoreClient.processGateway({
      operation: "SUBMIT_REQUEST",
      organizationId: ctx.organizationId,
      actorId: ctx.userId,
      childAIId,
      ipAddress: getClientIp(req),
      source: "CHILD_AI",
      payload: {
        type,
        description: payload?.description ?? "",
        childAIId,
      },
    });

    if (!result.allowed) {
      return NextResponse.json({ error: result.reason }, { status: 403 });
    }

    return NextResponse.json(
      {
        id: result.nexusRequestId,
        status: "PENDING",
        message: "Solicitação enviada via Gateway Nexus. Aguardando aprovação.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[NEXUS_REQUEST_POST]", error);
    return NextResponse.json({ error: "Erro ao enviar solicitação." }, { status: 500 });
  }
}

export async function GET() {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const result = await nexusCoreClient.processGateway({
      operation: "QUERY_STATUS",
      organizationId: ctx.organizationId,
      actorId: ctx.userId,
      source: "CHILD_AI",
    });

    if (!result.allowed) {
      return NextResponse.json({ error: result.reason }, { status: 403 });
    }

    return NextResponse.json(result.data);
  } catch (error) {
    console.error("[NEXUS_REQUEST_GET]", error);
    return NextResponse.json({ error: "Erro ao listar solicitações." }, { status: 500 });
  }
}
