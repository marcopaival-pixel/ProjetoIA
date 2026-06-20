import type { Plan } from "@prisma/client";
import { db } from "@/lib/db";
import { getSubscriptionAccessState, isSubscriptionBlocked } from "@/lib/billing/subscription-access";
import { getPlanLimits } from "@/lib/plans/limits";

/** Escolha obrigatória quando o tenant tem mais IAs elegíveis que este valor. */
export const DESKTOP_CHILD_AI_CHOICE_THRESHOLD = 2;

export type EligibleDesktopChildAI = {
  id: string;
  name: string;
  slug: string;
  primaryColor: string;
  accentColor: string;
  avatarType: string;
  avatarConfig: unknown;
};

export type DesktopChildAIAccess = {
  eligibleChildAIs: EligibleDesktopChildAI[];
  plan: Plan;
  planLimit: number;
  subscriptionState: Awaited<ReturnType<typeof getSubscriptionAccessState>>;
  canDownload: boolean;
  canChooseChildAI: boolean;
  blockReason: string | null;
};

const childAISelect = {
  id: true,
  name: true,
  slug: true,
  primaryColor: true,
  accentColor: true,
  avatarType: true,
  avatarConfig: true,
} as const;

export async function getDesktopChildAIAccess(organizationId: string): Promise<DesktopChildAIAccess> {
  const [organization, subscriptionState] = await Promise.all([
    db.organization.findUnique({
      where: { id: organizationId },
      select: { plan: true, subscription: { select: { plan: true } } },
    }),
    getSubscriptionAccessState(organizationId),
  ]);

  const plan = organization?.subscription?.plan ?? organization?.plan ?? "STARTER";
  const planLimit = getPlanLimits(plan).maxChildAIs;

  const eligibleChildAIs = await db.childAI.findMany({
    where: { organizationId, deletedAt: null, isActive: true },
    orderBy: { createdAt: "asc" },
    take: planLimit,
    select: childAISelect,
  });

  let blockReason: string | null = null;
  if (isSubscriptionBlocked(subscriptionState)) {
    blockReason = "Assinatura suspensa ou cancelada. Regularize para usar o Athenas Desktop.";
  } else if (eligibleChildAIs.length === 0) {
    blockReason = "Nenhuma IA Filha ativa incluída no seu plano. Crie ou ative uma IA no painel.";
  }

  return {
    eligibleChildAIs,
    plan,
    planLimit,
    subscriptionState,
    canDownload: blockReason === null,
    canChooseChildAI: eligibleChildAIs.length > DESKTOP_CHILD_AI_CHOICE_THRESHOLD,
    blockReason,
  };
}

export function isEligibleChildAI(childAIId: string, access: DesktopChildAIAccess): boolean {
  return access.eligibleChildAIs.some((c) => c.id === childAIId);
}

export type ResolveChildAISelectionInput = {
  access: DesktopChildAIAccess;
  requestedChildAIId?: string | null;
  preferredChildAIId?: string | null;
  existingChildAIId?: string | null;
};

export type ResolveChildAISelectionResult =
  | { ok: true; childAIId: string }
  | { ok: false; code: "BLOCKED"; message: string }
  | { ok: false; code: "SELECTION_REQUIRED"; message: string; eligibleChildAIs: EligibleDesktopChildAI[] }
  | { ok: false; code: "INVALID_CHILD_AI"; message: string };

export function resolveDesktopChildAISelection(
  input: ResolveChildAISelectionInput
): ResolveChildAISelectionResult {
  const { access, requestedChildAIId, preferredChildAIId, existingChildAIId } = input;

  if (!access.canDownload) {
    return {
      ok: false,
      code: "BLOCKED",
      message: access.blockReason ?? "Desktop indisponível para este tenant.",
    };
  }

  const { eligibleChildAIs, canChooseChildAI } = access;

  if (requestedChildAIId) {
    if (!isEligibleChildAI(requestedChildAIId, access)) {
      return {
        ok: false,
        code: "INVALID_CHILD_AI",
        message: "IA Filha não incluída no seu plano ou inativa.",
      };
    }
    return { ok: true, childAIId: requestedChildAIId };
  }

  if (canChooseChildAI) {
    return {
      ok: false,
      code: "SELECTION_REQUIRED",
      message: "Selecione qual IA Filha deseja usar no desktop.",
      eligibleChildAIs,
    };
  }

  const fallback =
    (existingChildAIId && isEligibleChildAI(existingChildAIId, access) ? existingChildAIId : null) ??
    (preferredChildAIId && isEligibleChildAI(preferredChildAIId, access) ? preferredChildAIId : null) ??
    eligibleChildAIs[0]?.id ??
    null;

  if (!fallback) {
    return {
      ok: false,
      code: "BLOCKED",
      message: "Nenhuma IA Filha disponível no plano.",
    };
  }

  return { ok: true, childAIId: fallback };
}

export async function getEligibleChildAIById(organizationId: string, childAIId: string) {
  const access = await getDesktopChildAIAccess(organizationId);
  if (!isEligibleChildAI(childAIId, access)) return null;
  return access.eligibleChildAIs.find((c) => c.id === childAIId) ?? null;
}
