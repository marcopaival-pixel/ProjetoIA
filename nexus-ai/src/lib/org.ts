import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import type { AdminAccessMode } from "@prisma/client";
import { logAdminAudit } from "@/lib/admin-access";
import { AdminAccessSensitiveActionError } from "@/lib/admin-access-policy";
import {
  getSubscriptionAccessState,
  SubscriptionSuspendedError,
  type SubscriptionAccessState,
} from "@/lib/billing/subscription-access";
import { PermissionError, requirePermission, type Permission } from "@/lib/permissions";

export type OrgContext = {
  organizationId: string;
  userId: string;
  role: string;
  childAIId: string | null;
  adminAccess?: {
    sessionId: string;
    mode: AdminAccessMode;
    organizationName: string;
  };
  subscriptionState?: SubscriptionAccessState;
};

export async function getOrgContext(): Promise<OrgContext | null> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;

  if (session.adminAccess?.sessionId) {
    const organization = await db.organization.findUnique({
      where: { id: session.adminAccess.organizationId },
      include: { childAIs: { take: 1 } },
    });

    if (!organization) return null;

    const subscriptionState = await getSubscriptionAccessState(session.adminAccess.organizationId);

    return {
      organizationId: session.adminAccess.organizationId,
      userId: session.user.id,
      role: session.adminAccess.mode === "VIEW" ? "VIEWER" : "OWNER",
      childAIId: organization.childAIs?.[0]?.id ?? null,
      adminAccess: {
        sessionId: session.adminAccess.sessionId,
        mode: session.adminAccess.mode,
        organizationName: session.adminAccess.organizationName,
      },
      subscriptionState,
    };
  }

  if (session.user.isSuperAdmin) {
    return null;
  }

  const membership = await db.organizationMember.findFirst({
    where: { userId: session.user.id },
    include: { organization: { include: { childAIs: { take: 1 } } } },
  });

  if (!membership) {
    try {
      const org = await db.organization.create({
        data: {
          name: "Meu Ecossistema",
          slug: "meu-ecossistema-" + session.user.id.substring(0, 8) + "-" + Date.now(),
          plan: "STARTER",
          members: {
            create: {
              userId: session.user.id,
              role: "OWNER",
            },
          },
        },
        include: { childAIs: { take: 1 } },
      });

      return {
        organizationId: org.id,
        userId: session.user.id,
        role: "OWNER",
        childAIId: null,
        subscriptionState: "NONE" as SubscriptionAccessState,
      };
    } catch {
      const retry = await db.organizationMember.findFirst({
        where: { userId: session.user.id },
        include: { organization: { include: { childAIs: { take: 1 } } } },
      });
      if (!retry) return null;
      return {
        organizationId: retry.organizationId,
        userId: session.user.id,
        role: retry.role,
        childAIId: retry.organization.childAIs?.[0]?.id ?? null,
        subscriptionState: await getSubscriptionAccessState(retry.organizationId),
      };
    }
  }

  return {
    organizationId: membership.organizationId,
    userId: session.user.id,
    role: membership.role,
    childAIId: membership.organization.childAIs?.[0]?.id ?? null,
    subscriptionState: await getSubscriptionAccessState(membership.organizationId),
  };
}

export function assertCanWrite(ctx: OrgContext): void {
  if (ctx.adminAccess?.mode === "VIEW") {
    throw new AdminAccessReadOnlyError();
  }

  if (
    ctx.adminAccess?.mode !== "MAINTENANCE" &&
    (ctx.subscriptionState === "PAST_DUE" || ctx.subscriptionState === "CANCELLED")
  ) {
    throw new SubscriptionSuspendedError();
  }
}

export function requireOrgWrite(ctx: OrgContext, permission: Permission): void {
  assertCanWrite(ctx);
  requirePermission(ctx.role, permission, ctx.adminAccess?.mode);
}

export function isOrgWriteError(
  error: unknown
): error is
  | PermissionError
  | AdminAccessReadOnlyError
  | AdminAccessSensitiveActionError
  | SubscriptionSuspendedError {
  return (
    error instanceof PermissionError ||
    error instanceof AdminAccessReadOnlyError ||
    error instanceof AdminAccessSensitiveActionError ||
    error instanceof SubscriptionSuspendedError
  );
}

export async function logAdminWriteAction(
  ctx: OrgContext,
  params: {
    action: string;
    description: string;
    metadata?: Record<string, unknown>;
    ipAddress?: string;
  }
): Promise<void> {
  if (!ctx.adminAccess) return;

  await logAdminAudit({
    adminUserId: ctx.userId,
    organizationId: ctx.organizationId,
    adminAccessSessionId: ctx.adminAccess.sessionId,
    action: params.action,
    description: params.description,
    metadata: params.metadata,
    ipAddress: params.ipAddress,
  });
}

export class AdminAccessReadOnlyError extends Error {
  constructor() {
    super("Modo visualização: alterações não permitidas");
    this.name = "AdminAccessReadOnlyError";
  }
}

export async function ensureOrgKnowledgeBase(organizationId: string) {
  const { getDbForOrganization } = await import("@/lib/db/tenant-db");
  const targetDb = await getDbForOrganization(organizationId);

  const existing = await targetDb.knowledgeBase.findFirst({
    where: { organizationId, childAIId: null, childAIRefId: null },
  });
  if (existing) return existing;

  return targetDb.knowledgeBase.create({
    data: {
      organizationId,
      name: "Central de Conhecimento Empresarial",
      description: "Biblioteca central da IA Mãe — documentos, processos e contexto organizacional",
      category: "empresarial",
    },
  });
}

export async function ensureChildAIKnowledgeBase(organizationId: string, childAIId: string, childAIName: string) {
  const { getDbForOrganization } = await import("@/lib/db/tenant-db");
  const targetDb = await getDbForOrganization(organizationId);

  const existing = await targetDb.knowledgeBase.findFirst({
    where: { organizationId, childAIId },
  });
  if (existing) return existing;

  return targetDb.knowledgeBase.create({
    data: {
      organizationId,
      childAIId,
      name: `Conhecimento — ${childAIName}`,
      description: `Base de conhecimento da IA Filha ${childAIName}`,
      category: "ia-filha",
    },
  });
}
