import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError } from "@/lib/org";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const org = await db.organization.findUnique({
      where: { id: ctx.organizationId },
      select: {
        expiryNotifyEmail: true,
        expiryNotifyWhatsApp: true,
        expiryNotifyEmailAddress: true,
        expiryNotifyWhatsAppPhone: true,
      },
    });

    if (!org) return NextResponse.json({ error: "Organização não encontrada." }, { status: 404 });

    const whatsAppIntegration = await db.integration.findFirst({
      where: { organizationId: ctx.organizationId, type: "WHATSAPP", isActive: true },
      select: { id: true, config: true },
    });

    const waConfig = (whatsAppIntegration?.config ?? {}) as {
      phoneNumberId?: string;
      notifyPhone?: string;
    };

    return NextResponse.json({
      expiryNotifyEmail: org.expiryNotifyEmail,
      expiryNotifyWhatsApp: org.expiryNotifyWhatsApp,
      expiryNotifyEmailAddress: org.expiryNotifyEmailAddress,
      expiryNotifyWhatsAppPhone: org.expiryNotifyWhatsAppPhone,
      hasWhatsAppIntegration: !!whatsAppIntegration?.id,
      whatsAppNotifyPhoneFromIntegration: waConfig.notifyPhone ?? null,
      emailProviderConfigured: !!process.env.RESEND_API_KEY,
    });
  } catch (error) {
    console.error("[SETTINGS_NOTIFICATIONS_GET]", error);
    return NextResponse.json({ error: "Erro ao carregar notificações." }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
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

    const updated = await db.organization.update({
      where: { id: ctx.organizationId },
      data: {
        ...(typeof body.expiryNotifyEmail === "boolean"
          ? { expiryNotifyEmail: body.expiryNotifyEmail }
          : {}),
        ...(typeof body.expiryNotifyWhatsApp === "boolean"
          ? { expiryNotifyWhatsApp: body.expiryNotifyWhatsApp }
          : {}),
        ...(body.expiryNotifyEmailAddress !== undefined
          ? {
              expiryNotifyEmailAddress:
                typeof body.expiryNotifyEmailAddress === "string" &&
                body.expiryNotifyEmailAddress.trim()
                  ? body.expiryNotifyEmailAddress.trim()
                  : null,
            }
          : {}),
        ...(body.expiryNotifyWhatsAppPhone !== undefined
          ? {
              expiryNotifyWhatsAppPhone:
                typeof body.expiryNotifyWhatsAppPhone === "string" &&
                body.expiryNotifyWhatsAppPhone.trim()
                  ? body.expiryNotifyWhatsAppPhone.trim()
                  : null,
            }
          : {}),
      },
      select: {
        expiryNotifyEmail: true,
        expiryNotifyWhatsApp: true,
        expiryNotifyEmailAddress: true,
        expiryNotifyWhatsAppPhone: true,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("[SETTINGS_NOTIFICATIONS_PUT]", error);
    return NextResponse.json({ error: "Erro ao salvar notificações." }, { status: 500 });
  }
}
