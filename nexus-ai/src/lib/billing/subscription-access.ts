import { db } from "@/lib/db";
import type { OrgContext } from "@/lib/org";

export type SubscriptionAccessState = "ACTIVE" | "PAST_DUE" | "CANCELLED" | "NONE";

export class SubscriptionSuspendedError extends Error {
  constructor(message = "Conta suspensa por inadimplência. Regularize sua assinatura para continuar.") {
    super(message);
    this.name = "SubscriptionSuspendedError";
  }
}

export async function getSubscriptionAccessState(
  organizationId: string
): Promise<SubscriptionAccessState> {
  const subscription = await db.subscription.findUnique({
    where: { organizationId },
    select: { status: true },
  });

  if (!subscription) return "NONE";
  if (subscription.status === "PAST_DUE") return "PAST_DUE";
  if (subscription.status === "CANCELLED") return "CANCELLED";
  return "ACTIVE";
}

export async function assertSubscriptionActive(ctx: OrgContext): Promise<void> {
  if (ctx.adminAccess?.mode === "MAINTENANCE") return;

  const state = await getSubscriptionAccessState(ctx.organizationId);
  if (state === "PAST_DUE" || state === "CANCELLED") {
    throw new SubscriptionSuspendedError();
  }
}

export function isSubscriptionBlocked(state: SubscriptionAccessState): boolean {
  return state === "PAST_DUE" || state === "CANCELLED";
}
