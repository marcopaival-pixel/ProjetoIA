import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { channelLabel, channelProductName } from "@/lib/desktop/channel";
import { getDesktopChildAIAccess } from "@/lib/desktop/child-ai-access";
import { desktopCorsHeaders, getDesktopContext, withDesktopCors } from "@/lib/desktop/context";
import { getMotherModulesForRole } from "@/lib/desktop/mother-modules";
import { getModulesForRole } from "@/lib/desktop/modules";
import { nexusCoreClient } from "@/lib/nexus-core-client";
import { parseMotherAvatarConfig } from "@/lib/mother-ai-config";
import { parseAvatarMode } from "@/lib/avatar";
import { ROLE_LABELS } from "@/lib/permissions";

function getBaseUrl(req: NextRequest): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXTAUTH_URL ?? req.nextUrl.origin;
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: desktopCorsHeaders(req.headers.get("origin")),
  });
}

export async function GET(req: NextRequest) {
  const origin = req.headers.get("origin");
  try {
    const ctx = await getDesktopContext(req);
    if (!ctx) {
      return withDesktopCors(NextResponse.json({ error: "Unauthorized" }, { status: 401 }), origin);
    }

    const baseUrl = getBaseUrl(req).replace(/\/$/, "");
    const user = await db.user.findUnique({
      where: { id: ctx.userId },
      select: { id: true, name: true, email: true, image: true },
    });

    if (ctx.channel === "MOTHER") {
      const [organization, motherAI] = await Promise.all([
        db.organization.findUnique({
          where: { id: ctx.organizationId },
          select: { id: true, name: true, slug: true, plan: true, logo: true },
        }),
        nexusCoreClient.getMotherAI(),
      ]);

      const m =
        motherAI && typeof motherAI === "object"
          ? (motherAI as {
              name?: string;
              avatarType?: string;
              avatarConfig?: unknown;
              voiceId?: string | null;
            })
          : null;

      const avatarConfig = parseMotherAvatarConfig(m?.avatarConfig) as Record<string, unknown>;
      const modules = getMotherModulesForRole(ctx.role).map((mod) => ({
        id: mod.id,
        label: mod.label,
        path: mod.path,
        url: `${baseUrl}${mod.path}`,
      }));

      return withDesktopCors(
        NextResponse.json({
          channel: "MOTHER",
          productName: channelProductName("MOTHER"),
          channelLabel: channelLabel("MOTHER"),
          tenantName: m?.name ?? "Athenas IA Mãe",
          organization,
          user,
          role: ctx.role,
          roleLabel: "Super Administrador",
          personaName: m?.name ?? "Athenas IA Mãe",
          defaultChildAIId: null,
          childAIs: [],
          modules,
          avatar: {
            url: (avatarConfig.url as string) ?? null,
            type: m?.avatarType ?? "SPHERE",
            primaryColor: (avatarConfig.primaryColor as string) ?? "#00f0ff",
            accentColor: (avatarConfig.accentColor as string) ?? "#6366f1",
            mode: parseAvatarMode(avatarConfig.avatarMode),
          },
          voice: {
            enabled: true,
            pushToTalk: true,
            wakeWordEnabled: false,
            voiceId: m?.voiceId ?? "alloy",
          },
          showWrittenResponse: avatarConfig.showWrittenResponse ?? false,
          shortcuts: {
            openAssistant: "Ctrl+Shift+A",
            openNexus: "Ctrl+Shift+N",
            pushToTalk: "Ctrl+Space",
          },
          nexusUrl: `${baseUrl}/admin`,
          features: {
            voice: true,
            avatar: true,
            wakeWord: false,
            localActions: false,
            nexusWebView: true,
          },
        }),
        origin
      );
    }

    const [organization, childAccess] = await Promise.all([
      db.organization.findUnique({
        where: { id: ctx.organizationId },
        select: { id: true, name: true, slug: true, plan: true, logo: true },
      }),
      getDesktopChildAIAccess(ctx.organizationId),
    ]);

    const selectedChild =
      childAccess.eligibleChildAIs.find((c) => c.id === ctx.childAIId) ??
      childAccess.eligibleChildAIs[0] ??
      null;

    const avatarConfig = (selectedChild?.avatarConfig as Record<string, unknown>) ?? {};
    const modules = getModulesForRole(ctx.role).map((mod) => ({
      id: mod.id,
      label: mod.label,
      path: mod.path,
      url: `${baseUrl}${mod.path}`,
    }));

    return withDesktopCors(
      NextResponse.json({
        channel: "CHILD",
        productName: channelProductName("CHILD"),
        channelLabel: channelLabel("CHILD"),
        tenantName: organization?.name,
        organization,
        user,
        role: ctx.role,
        roleLabel: ROLE_LABELS[ctx.role as keyof typeof ROLE_LABELS] ?? ctx.role,
        personaName: selectedChild?.name ?? "Athenas",
        childAIs: childAccess.eligibleChildAIs,
        defaultChildAIId: selectedChild?.id ?? null,
        canChooseChildAI: childAccess.canChooseChildAI,
        planLimit: childAccess.planLimit,
        subscriptionState: childAccess.subscriptionState,
        modules,
        avatar: {
          url: (avatarConfig.url as string) ?? null,
          type: selectedChild?.avatarType ?? "default",
          primaryColor: selectedChild?.primaryColor ?? "#6366f1",
          accentColor: selectedChild?.accentColor ?? "#818cf8",
        },
        voice: {
          enabled: true,
          pushToTalk: true,
          wakeWordEnabled: false,
        },
        showWrittenResponse: true,
        shortcuts: {
          openAssistant: "Ctrl+Shift+A",
          openNexus: "Ctrl+Shift+N",
          pushToTalk: "Ctrl+Space",
        },
        nexusUrl: `${baseUrl}/dashboard`,
        features: {
          voice: true,
          avatar: true,
          wakeWord: false,
          localActions: false,
          nexusWebView: true,
        },
      }),
      origin
    );
  } catch (error) {
    console.error("[DESKTOP_CONFIG]", error);
    return withDesktopCors(NextResponse.json({ error: "Erro ao carregar configuração" }, { status: 500 }), origin);
  }
}
