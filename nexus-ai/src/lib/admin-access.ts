import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import type { AdminAccessMode, Prisma } from "@prisma/client";
import { validateMaintenanceReason } from "@/lib/admin-access-policy";

export {
  AdminAccessSensitiveActionError,
  assertNotSensitiveAdminAction,
  validateMaintenanceReason,
  isIntegrationApiKeyPanel,
  createsApiCredentials,
} from "@/lib/admin-access-policy";

export type AdminAccessContext = {
  sessionId: string;
  organizationId: string;
  organizationName: string;
  mode: AdminAccessMode;
  startedAt: string;
};

export async function requireSuperAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.isSuperAdmin) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}

export function getClientIp(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

export function getUserAgent(req: Request): string | undefined {
  return req.headers.get("user-agent") ?? undefined;
}

export async function logAdminAudit(params: {
  adminUserId: string;
  action: string;
  organizationId?: string;
  adminAccessSessionId?: string;
  description?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}) {
  return db.adminAuditLog.create({
    data: {
      adminUserId: params.adminUserId,
      organizationId: params.organizationId,
      adminAccessSessionId: params.adminAccessSessionId,
      action: params.action,
      description: params.description,
      metadata: (params.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
      ipAddress: params.ipAddress,
    },
  });
}

export async function startAdminAccess(params: {
  adminUserId: string;
  organizationId: string;
  mode: AdminAccessMode;
  reason?: string;
  ipAddress?: string;
  userAgent?: string;
}) {
  const organization = await db.organization.findUnique({
    where: { id: params.organizationId },
    select: { id: true, name: true, isActive: true },
  });

  if (!organization) {
    throw new Error("ORG_NOT_FOUND");
  }

  if (!organization.isActive) {
    throw new Error("ORG_INACTIVE");
  }

  if (
    params.mode === "MAINTENANCE" &&
    !validateMaintenanceReason(params.mode, params.reason).valid
  ) {
    throw new Error("REASON_REQUIRED");
  }

  await db.adminAccessSession.updateMany({
    where: {
      adminUserId: params.adminUserId,
      endedAt: null,
    },
    data: { endedAt: new Date() },
  });

  const accessSession = await db.adminAccessSession.create({
    data: {
      adminUserId: params.adminUserId,
      organizationId: params.organizationId,
      mode: params.mode,
      reason: params.reason,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    },
    include: {
      organization: { select: { name: true } },
    },
  });

  await logAdminAudit({
    adminUserId: params.adminUserId,
    organizationId: params.organizationId,
    adminAccessSessionId: accessSession.id,
    action: "ACCESS_START",
    description:
      params.mode === "VIEW"
        ? "Início de visualização como cliente"
        : "Início de modo manutenção",
    metadata: { mode: params.mode, reason: params.reason },
    ipAddress: params.ipAddress,
  });

  return accessSession;
}

export async function endAdminAccess(params: {
  adminUserId: string;
  sessionId?: string;
  ipAddress?: string;
}) {
  const activeSession = params.sessionId
    ? await db.adminAccessSession.findFirst({
        where: {
          id: params.sessionId,
          adminUserId: params.adminUserId,
          endedAt: null,
        },
        include: { organization: { select: { name: true } } },
      })
    : await db.adminAccessSession.findFirst({
        where: { adminUserId: params.adminUserId, endedAt: null },
        orderBy: { startedAt: "desc" },
        include: { organization: { select: { name: true } } },
      });

  if (!activeSession) {
    return null;
  }

  const endedAt = new Date();
  const durationMinutes = Math.max(
    1,
    Math.round((endedAt.getTime() - activeSession.startedAt.getTime()) / 60000)
  );

  await db.adminAccessSession.update({
    where: { id: activeSession.id },
    data: { endedAt },
  });

  await logAdminAudit({
    adminUserId: params.adminUserId,
    organizationId: activeSession.organizationId,
    adminAccessSessionId: activeSession.id,
    action: "ACCESS_END",
    description: `Encerramento de acesso ao cliente ${activeSession.organization.name}`,
    metadata: {
      mode: activeSession.mode,
      durationMinutes,
    },
    ipAddress: params.ipAddress,
  });

  return { session: activeSession, durationMinutes };
}

export async function resolveAdminAccessFromToken(
  sessionId: string | null | undefined
): Promise<AdminAccessContext | null> {
  if (!sessionId) return null;

  const accessSession = await db.adminAccessSession.findUnique({
    where: { id: sessionId },
    include: { organization: { select: { name: true } } },
  });

  if (!accessSession || accessSession.endedAt) {
    return null;
  }

  return {
    sessionId: accessSession.id,
    organizationId: accessSession.organizationId,
    organizationName: accessSession.organization.name,
    mode: accessSession.mode,
    startedAt: accessSession.startedAt.toISOString(),
  };
}

export async function getActiveAdminAccessForUser(userId: string) {
  const accessSession = await db.adminAccessSession.findFirst({
    where: { adminUserId: userId, endedAt: null },
    orderBy: { startedAt: "desc" },
    include: { organization: { select: { name: true } } },
  });

  if (!accessSession) return null;

  return {
    sessionId: accessSession.id,
    organizationId: accessSession.organizationId,
    organizationName: accessSession.organization.name,
    mode: accessSession.mode,
    startedAt: accessSession.startedAt.toISOString(),
  };
}
