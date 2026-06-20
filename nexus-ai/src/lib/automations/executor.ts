import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import { sendWhatsAppText } from "@/lib/integrations/whatsapp";
import {
  getAutomations,
  getAutomationMeta,
  withAutomationMeta,
  type Automation,
  type AutomationContext,
  type AutomationTrigger,
} from "./templates";

export type AutomationRunResult = {
  automationId: string;
  name: string;
  status: "success" | "failed" | "skipped";
  error?: string;
};

function channelMatches(automation: Automation, context: AutomationContext): boolean {
  const normalized = automation.channel.toLowerCase();
  if (normalized === "whatsapp" && context.channel !== "WHATSAPP") return false;
  if (normalized === "web" && context.channel !== "WEB") return false;
  if (normalized === "telegram" && context.channel !== "TELEGRAM") return false;
  return true;
}

async function deliverAutomation(
  automation: Automation,
  context: AutomationContext
): Promise<{ ok: boolean; error?: string; skipped?: boolean }> {
  const channel = automation.channel.toLowerCase();

  if (context.conversationId && context.channel === "WEB") {
    if (channel === "whatsapp") return { ok: true, skipped: true };
    await db.message.create({
      data: {
        conversationId: context.conversationId,
        role: "ASSISTANT",
        content: automation.message,
        metadata: { automationId: automation.id, automated: true },
      },
    });
    return { ok: true };
  }

  if (!channelMatches(automation, context)) {
    return { ok: true, skipped: true };
  }

  if (channel === "whatsapp") {
    if (!context.phone || !context.phoneNumberId || !context.accessToken) {
      return { ok: false, error: "Integração WhatsApp ou telefone ausente." };
    }
    const result = await sendWhatsAppText(
      context.phone,
      automation.message,
      context.phoneNumberId,
      context.accessToken
    );
    return result.ok ? { ok: true } : { ok: false, error: result.error };
  }

  if (context.conversationId) {
    await db.message.create({
      data: {
        conversationId: context.conversationId,
        role: "ASSISTANT",
        content: automation.message,
        metadata: { automationId: automation.id, automated: true },
      },
    });
    return { ok: true };
  }

  return { ok: false, error: "Canal sem destino configurado." };
}

export async function triggerAutomations(params: {
  childAIId: string;
  organizationId: string;
  trigger: AutomationTrigger;
  context?: AutomationContext;
}): Promise<AutomationRunResult[]> {
  const childAI = await db.childAI.findFirst({
    where: {
      id: params.childAIId,
      organizationId: params.organizationId,
      deletedAt: null,
      isActive: true,
    },
  });

  if (!childAI) return [];

  const config = (childAI.config as Record<string, unknown>) ?? {};
  const automations = getAutomations(config).filter(
    (a) => a.isActive && a.trigger === params.trigger
  );

  if (automations.length === 0) return [];

  let context = params.context ?? {};

  if (
    automations.some((a) => a.channel.toLowerCase() === "whatsapp") &&
    !context.phoneNumberId
  ) {
    const integration = await db.integration.findFirst({
      where: {
        organizationId: params.organizationId,
        type: "WHATSAPP",
        isActive: true,
      },
    });
    if (integration) {
      const ic = integration.config as Record<string, unknown>;
      context = {
        ...context,
        phoneNumberId: ic.phoneNumberId as string | undefined,
        accessToken: ic.accessToken as string | undefined,
        channel: context.channel ?? "WHATSAPP",
      };
    }
  }

  const results: AutomationRunResult[] = [];
  let nextConfig = config;

  for (const automation of automations) {
    const meta = getAutomationMeta(nextConfig);
    const currentCount = meta[automation.id]?.executionCount ?? 0;

    const delivery = await deliverAutomation(automation, context);
    const status = delivery.skipped ? "skipped" : delivery.ok ? "success" : "failed";

    if (!delivery.skipped) {
      nextConfig = withAutomationMeta(nextConfig, automation.id, {
        executionCount: delivery.ok ? currentCount + 1 : currentCount,
        lastExecutedAt: new Date().toISOString(),
        lastStatus: status === "skipped" ? undefined : status,
        lastError: delivery.error ?? null,
      });
    }

    results.push({
      automationId: automation.id,
      name: automation.name,
      status,
      error: delivery.error,
    });
  }

  if (results.some((r) => r.status !== "skipped")) {
    await db.childAI.update({
      where: { id: childAI.id },
      data: { config: nextConfig as Prisma.InputJsonValue },
    });
  }

  return results;
}
