import { db } from "@/lib/db";
import { sendEmail } from "@/lib/notifications/email";
import { sendWhatsAppText, type WhatsAppConfig } from "@/lib/integrations/whatsapp";
import { EXPIRY_WARNING_HOURS, parseMemoryMetadata } from "@/lib/memory/expiry-warnings";

export type ExpiryMemoryPayload = {
  id: string;
  title: string;
  content: string;
  category: string;
  expiresAt: Date;
  childAIId: string | null;
};

export type ExpiryDeliveryResult = {
  emailSent: boolean;
  whatsAppSent: boolean;
  errors: string[];
};

export function getAppBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.NEXTAUTH_URL ??
    "http://localhost:3000"
  ).replace(/\/$/, "");
}

export function buildMemoryExpiryActionUrl(memoryId: string): string {
  return `${getAppBaseUrl()}/dashboard/memory?highlight=${encodeURIComponent(memoryId)}`;
}

export function formatExpiryWarningMessage(
  memory: ExpiryMemoryPayload,
  orgName: string,
  childAIName?: string | null,
  actionUrl?: string
): { subject: string; html: string; text: string; whatsApp: string } {
  const expiresAt = memory.expiresAt.toLocaleString("pt-BR");
  const scope = childAIName ? ` (${childAIName})` : "";
  const subject = `[Athenas] Memória expira em ${EXPIRY_WARNING_HOURS}h — ${memory.title}`;
  const link = actionUrl ?? buildMemoryExpiryActionUrl(memory.id);

  const text = [
    `Olá,`,
    ``,
    `Uma memória operacional da organização "${orgName}"${scope} expira em breve:`,
    ``,
    `Título: ${memory.title}`,
    `Categoria: ${memory.category}`,
    `Expira em: ${expiresAt}`,
    ``,
    memory.content.slice(0, 500),
    memory.content.length > 500 ? "..." : "",
    ``,
    `Gerenciar memória: ${link}`,
    `Promova à Camada Empresa ou renove o TTL antes da expiração.`,
  ]
    .filter(Boolean)
    .join("\n");

  const html = `
    <p>Olá,</p>
    <p>Uma memória operacional da organização <strong>${orgName}</strong>${scope ? ` (<strong>${childAIName}</strong>)` : ""} expira em breve:</p>
    <ul>
      <li><strong>Título:</strong> ${memory.title}</li>
      <li><strong>Categoria:</strong> ${memory.category}</li>
      <li><strong>Expira em:</strong> ${expiresAt}</li>
    </ul>
    <p>${memory.content.slice(0, 500).replace(/\n/g, "<br>")}${memory.content.length > 500 ? "..." : ""}</p>
    <p><a href="${link}">Abrir memória no painel</a> — promova à Camada Empresa ou renove o TTL.</p>
  `;

  const whatsApp = `⚠️ *Athenas IA* — Memória expira em ${EXPIRY_WARNING_HOURS}h\n\n*${memory.title}*\nCategoria: ${memory.category}\nExpira: ${expiresAt}\n\n${memory.content.slice(0, 200)}${memory.content.length > 200 ? "..." : ""}\n\n🔗 ${link}`;

  return { subject, html, text, whatsApp };
}

async function resolveEmailRecipients(
  organizationId: string,
  overrideEmail?: string | null
): Promise<string[]> {
  if (overrideEmail?.trim()) return [overrideEmail.trim()];

  const members = await db.organizationMember.findMany({
    where: {
      organizationId,
      role: { in: ["OWNER", "ADMIN"] },
    },
    include: { user: { select: { email: true } } },
  });

  return [...new Set(members.map((m) => m.user.email).filter(Boolean))];
}

async function resolveWhatsAppTarget(
  organizationId: string,
  overridePhone?: string | null
): Promise<{ phone: string; phoneNumberId: string; accessToken: string } | null> {
  const integration = await db.integration.findFirst({
    where: { organizationId, type: "WHATSAPP", isActive: true },
    select: { config: true },
  });

  if (!integration) return null;

  const config = integration.config as WhatsAppConfig;
  if (!config.phoneNumberId || !config.accessToken) return null;

  const phone = overridePhone?.trim() || config.notifyPhone?.trim();
  if (!phone) return null;

  return {
    phone,
    phoneNumberId: config.phoneNumberId,
    accessToken: config.accessToken,
  };
}

export async function deliverExpiryWarning(
  organizationId: string,
  memory: ExpiryMemoryPayload
): Promise<ExpiryDeliveryResult> {
  const org = await db.organization.findUnique({
    where: { id: organizationId },
    select: {
      name: true,
      expiryNotifyEmail: true,
      expiryNotifyWhatsApp: true,
      expiryNotifyEmailAddress: true,
      expiryNotifyWhatsAppPhone: true,
    },
  });

  if (!org) {
    return { emailSent: false, whatsAppSent: false, errors: ["Organização não encontrada."] };
  }

  const meta = parseMemoryMetadata(
    (
      await db.memory.findUnique({
        where: { id: memory.id },
        select: { metadata: true },
      })
    )?.metadata
  );

  const expiresKey = memory.expiresAt.toISOString();
  const alreadyEmailed =
    meta.expiryEmailForExpiresAt === expiresKey && !!meta.expiryEmailSentAt;
  const alreadyWhatsApped =
    meta.expiryWhatsAppForExpiresAt === expiresKey && !!meta.expiryWhatsAppSentAt;

  let childAIName: string | null = null;
  if (memory.childAIId) {
    const child = await db.childAI.findUnique({
      where: { id: memory.childAIId },
      select: { name: true },
    });
    childAIName = child?.name ?? null;
  }

  const message = formatExpiryWarningMessage(memory, org.name, childAIName);
  const errors: string[] = [];
  let emailSent = false;
  let whatsAppSent = false;
  const sentAt = new Date().toISOString();

  if (org.expiryNotifyEmail && !alreadyEmailed) {
    const recipients = await resolveEmailRecipients(organizationId, org.expiryNotifyEmailAddress);
    const result = await sendEmail({
      to: recipients,
      subject: message.subject,
      html: message.html,
      text: message.text,
    });

    if (result.ok) {
      emailSent = true;
    } else if (result.error) {
      errors.push(`E-mail: ${result.error}`);
    }
  }

  if (org.expiryNotifyWhatsApp && !alreadyWhatsApped) {
    const wa = await resolveWhatsAppTarget(organizationId, org.expiryNotifyWhatsAppPhone);
    if (!wa) {
      errors.push("WhatsApp: integração inativa ou número de alerta não configurado.");
    } else {
      const result = await sendWhatsAppText(
        wa.phone,
        message.whatsApp,
        wa.phoneNumberId,
        wa.accessToken
      );
      if (result.ok) {
        whatsAppSent = true;
      } else if (result.error) {
        errors.push(`WhatsApp: ${result.error}`);
      }
    }
  }

  if (emailSent || whatsAppSent || errors.length > 0) {
    await db.memory.update({
      where: { id: memory.id },
      data: {
        metadata: {
          ...meta,
          ...(emailSent
            ? { expiryEmailSentAt: sentAt, expiryEmailForExpiresAt: expiresKey }
            : {}),
          ...(whatsAppSent
            ? { expiryWhatsAppSentAt: sentAt, expiryWhatsAppForExpiresAt: expiresKey }
            : {}),
          ...(errors.length > 0 ? { expiryDeliveryErrors: errors } : {}),
        },
      },
    });
  }

  return { emailSent, whatsAppSent, errors };
}
