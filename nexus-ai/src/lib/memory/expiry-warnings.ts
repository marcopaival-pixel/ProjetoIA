import { db } from "@/lib/db";
import { deliverExpiryWarning } from "@/lib/notifications/expiry-delivery";

export const EXPIRY_WARNING_HOURS = 24;

export type MemoryMetadata = {
  knowledgeLayer?: string;
  expiryWarningSentAt?: string;
  expiryWarningForExpiresAt?: string;
  expiryWarningAcknowledgedAt?: string;
  expiryEmailSentAt?: string;
  expiryEmailForExpiresAt?: string;
  expiryWhatsAppSentAt?: string;
  expiryWhatsAppForExpiresAt?: string;
  expiryDeliveryErrors?: string[];
  promotedToDocumentId?: string;
  promotedAt?: string;
  [key: string]: unknown;
};

export function parseMemoryMetadata(metadata: unknown): MemoryMetadata {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return {};
  return metadata as MemoryMetadata;
}

export type ExpiryNotification = {
  memoryId: string;
  title: string;
  content: string;
  category: string;
  expiresAt: string;
  hoursRemaining: number;
  childAIId: string | null;
  sentAt: string;
};

export async function findMemoriesNeedingExpiryWarning(organizationId?: string) {
  const now = new Date();
  const threshold = new Date(now.getTime() + EXPIRY_WARNING_HOURS * 60 * 60 * 1000);

  const candidates = await db.memory.findMany({
    where: {
      ...(organizationId ? { organizationId } : {}),
      expiresAt: { gt: now, lte: threshold },
      mergedIntoId: null,
    },
    select: {
      id: true,
      organizationId: true,
      title: true,
      content: true,
      category: true,
      expiresAt: true,
      childAIId: true,
      metadata: true,
    },
  });

  return candidates.filter((memory) => {
    if (!memory.expiresAt) return false;
    const meta = parseMemoryMetadata(memory.metadata);
    return meta.expiryWarningForExpiresAt !== memory.expiresAt.toISOString();
  });
}

export async function sendExpiryWarnings(options?: {
  organizationId?: string;
}): Promise<{
  notifiedCount: number;
  memoryIds: string[];
  emailSent: number;
  whatsAppSent: number;
}> {
  const toNotify = await findMemoriesNeedingExpiryWarning(options?.organizationId);
  const memoryIds: string[] = [];
  const sentAt = new Date().toISOString();
  let emailSent = 0;
  let whatsAppSent = 0;

  for (const memory of toNotify) {
    if (!memory.expiresAt) continue;
    const meta = parseMemoryMetadata(memory.metadata);

    await db.memory.update({
      where: { id: memory.id },
      data: {
        metadata: {
          ...meta,
          expiryWarningSentAt: sentAt,
          expiryWarningForExpiresAt: memory.expiresAt.toISOString(),
        },
      },
    });

    memoryIds.push(memory.id);

    if (memory.organizationId) {
      const delivery = await deliverExpiryWarning(memory.organizationId, {
        id: memory.id,
        title: memory.title,
        content: memory.content,
        category: memory.category,
        expiresAt: memory.expiresAt,
        childAIId: memory.childAIId,
      });

      if (delivery.emailSent) emailSent++;
      if (delivery.whatsAppSent) whatsAppSent++;
    }
  }

  if (memoryIds.length > 0) {
    console.log(
      `[MEMORY_EXPIRY_WARNING] ${memoryIds.length} aviso(s) — e-mail: ${emailSent}, WhatsApp: ${whatsAppSent}`
    );
  }

  return { notifiedCount: memoryIds.length, memoryIds, emailSent, whatsAppSent };
}

export async function listActiveExpiryNotifications(
  organizationId: string
): Promise<ExpiryNotification[]> {
  const now = new Date();
  const threshold = new Date(now.getTime() + EXPIRY_WARNING_HOURS * 60 * 60 * 1000);

  const memories = await db.memory.findMany({
    where: {
      organizationId,
      mergedIntoId: null,
      expiresAt: { gt: now, lte: threshold },
    },
    orderBy: { expiresAt: "asc" },
    take: 50,
  });

  return memories
    .map((memory) => {
      if (!memory.expiresAt) return null;
      const meta = parseMemoryMetadata(memory.metadata);
      if (!meta.expiryWarningSentAt) return null;
      if (
        meta.expiryWarningAcknowledgedAt &&
        meta.expiryWarningForExpiresAt === memory.expiresAt.toISOString()
      ) {
        return null;
      }

      const hoursRemaining = Math.max(
        1,
        Math.ceil((memory.expiresAt.getTime() - now.getTime()) / (60 * 60 * 1000))
      );

      return {
        memoryId: memory.id,
        title: memory.title,
        content: memory.content,
        category: memory.category,
        expiresAt: memory.expiresAt.toISOString(),
        hoursRemaining,
        childAIId: memory.childAIId,
        sentAt: meta.expiryWarningSentAt,
      } satisfies ExpiryNotification;
    })
    .filter((n): n is ExpiryNotification => n !== null);
}

export async function acknowledgeExpiryNotification(
  memoryId: string,
  organizationId: string
): Promise<boolean> {
  const memory = await db.memory.findFirst({
    where: { id: memoryId, organizationId },
  });
  if (!memory) return false;

  const meta = parseMemoryMetadata(memory.metadata);
  await db.memory.update({
    where: { id: memoryId },
    data: {
      metadata: {
        ...meta,
        expiryWarningAcknowledgedAt: new Date().toISOString(),
        expiryWarningForExpiresAt: memory.expiresAt?.toISOString(),
      },
    },
  });

  return true;
}
