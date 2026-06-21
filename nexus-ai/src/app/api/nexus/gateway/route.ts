import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError } from "@/lib/org";
import { getClientIp } from "@/lib/admin-access";
import { getPlanLimits } from "@/lib/plans/limits";
import { db } from "@/lib/db";
import { nexusCoreClient } from "@/lib/nexus-core-client";
import type { GatewayOperationId } from "@/lib/security/nexus-gateway";
import { checkRateLimit } from "@/lib/security/rate-limiter";

/**
 * Ponto de entrada único: IA Filha → Gateway Nexus → Nexus Core Service.
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      requireOrgWrite(ctx, "chat:use");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const organization = await db.organization.findUnique({
      where: { id: ctx.organizationId },
      select: { plan: true },
    });
    if (!organization) {
      return NextResponse.json({ error: "Organização não encontrada." }, { status: 404 });
    }

    const body = await req.json();
    const operation = body.operation as GatewayOperationId;
    const childAIId = body.childAIId as string | undefined;
    const payload = body.payload as Record<string, unknown> | undefined;

    const limits = getPlanLimits(organization.plan);

    // Verificação de Rate Limit
    const rateLimit = checkRateLimit(ctx.organizationId, limits.requestsPerMinuteLimit);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Limite de requisições excedido. Tente novamente mais tarde." },
        {
          status: 429,
          headers: {
            "X-RateLimit-Limit": String(limits.requestsPerMinuteLimit),
            "X-RateLimit-Remaining": String(rateLimit.remaining),
            "X-RateLimit-Reset": String(rateLimit.resetTime),
          },
        }
      );
    }

    if (operation !== "QUERY_STATUS") {
      if (!limits.canRequestNexus) {
        return NextResponse.json(
          { error: "Seu plano não permite solicitações à Nexus. Faça upgrade." },
          {
            status: 403,
            headers: {
              "X-RateLimit-Limit": String(limits.requestsPerMinuteLimit),
              "X-RateLimit-Remaining": String(rateLimit.remaining),
              "X-RateLimit-Reset": String(rateLimit.resetTime),
            },
          }
        );
      }
    }

    const result = await nexusCoreClient.processGateway({
      operation,
      organizationId: ctx.organizationId,
      actorId: ctx.userId,
      childAIId,
      ipAddress: getClientIp(req),
      source: "CHILD_AI",
      payload,
    });

    if (!result.allowed) {
      return NextResponse.json(
        { error: result.reason, auditLogId: result.auditLogId },
        {
          status: 403,
          headers: {
            "X-RateLimit-Limit": String(limits.requestsPerMinuteLimit),
            "X-RateLimit-Remaining": String(rateLimit.remaining),
            "X-RateLimit-Reset": String(rateLimit.resetTime),
          },
        }
      );
    }

    const response = NextResponse.json({
      status: result.status,
      auditLogId: result.auditLogId,
      nexusRequestId: result.nexusRequestId,
      data: result.data,
    });
    response.headers.set("X-RateLimit-Limit", String(limits.requestsPerMinuteLimit));
    response.headers.set("X-RateLimit-Remaining", String(rateLimit.remaining));
    response.headers.set("X-RateLimit-Reset", String(rateLimit.resetTime));
    return response;
  } catch (error) {
    console.error("[NEXUS_GATEWAY]", error);
    return NextResponse.json({ error: "Erro no Gateway Nexus." }, { status: 500 });
  }
}
