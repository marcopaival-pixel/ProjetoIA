import { db } from "@/lib/db";
import type { DesktopChannelValue } from "@/lib/desktop/channel";
import type { OrgContext } from "@/lib/org";
import { getSubscriptionAccessState } from "@/lib/billing/subscription-access";
import { getEligibleChildAIById } from "@/lib/desktop/child-ai-access";
import { verifyAccessToken } from "@/lib/desktop/tokens";

export type DesktopContext = OrgContext & {
  deviceId: string;
  channel: DesktopChannelValue;
  isSuperAdmin: boolean;
};

export async function getDesktopContext(req: Request): Promise<DesktopContext | null> {
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;

  const token = authHeader.slice(7).trim();
  const payload = verifyAccessToken(token);
  if (!payload) return null;

  const channel = payload.channel ?? "CHILD";

  const device = await db.desktopDevice.findFirst({
    where: {
      userId: payload.sub,
      deviceId: payload.deviceId,
      organizationId: payload.orgId,
      channel,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
  });
  if (!device) return null;

  if (channel === "MOTHER") {
    const user = await db.user.findUnique({
      where: { id: payload.sub },
      select: { isSuperAdmin: true },
    });
    if (!user?.isSuperAdmin) return null;

    void db.desktopDevice
      .update({ where: { id: device.id }, data: { lastSeenAt: new Date() } })
      .catch(() => {});

    return {
      organizationId: payload.orgId,
      userId: payload.sub,
      role: payload.role,
      childAIId: null,
      deviceId: payload.deviceId,
      channel: "MOTHER",
      isSuperAdmin: true,
      subscriptionState: await getSubscriptionAccessState(payload.orgId),
    };
  }

  const membership = await db.organizationMember.findUnique({
    where: {
      organizationId_userId: {
        organizationId: payload.orgId,
        userId: payload.sub,
      },
    },
  });
  if (!membership) return null;

  const resolvedChildAIId = device.childAIId ?? payload.childAIId ?? null;
  if (resolvedChildAIId) {
    const eligible = await getEligibleChildAIById(payload.orgId, resolvedChildAIId);
    if (!eligible) return null;
  }

  void db.desktopDevice
    .update({ where: { id: device.id }, data: { lastSeenAt: new Date() } })
    .catch(() => {});

  return {
    organizationId: payload.orgId,
    userId: payload.sub,
    role: membership.role,
    childAIId: resolvedChildAIId,
    deviceId: payload.deviceId,
    channel: "CHILD",
    isSuperAdmin: false,
    subscriptionState: await getSubscriptionAccessState(payload.orgId),
  };
}

const DEFAULT_DESKTOP_ORIGINS = [
  "http://localhost:1420",
  "tauri://localhost",
  "http://tauri.localhost",
  "https://tauri.localhost",
];

function isDesktopOrigin(origin: string): boolean {
  const extra =
    process.env.DESKTOP_ALLOWED_ORIGINS?.split(",").map((o) => o.trim()).filter(Boolean) ?? [];
  if (DEFAULT_DESKTOP_ORIGINS.includes(origin) || extra.includes(origin)) return true;
  if (origin.startsWith("tauri://")) return true;
  if (origin.endsWith(".localhost")) return true;
  if (/^https?:\/\/localhost(:\d+)?$/.test(origin)) return true;
  if (/^https?:\/\/127\.0\.0\.1(:\d+)?$/.test(origin)) return true;
  return false;
}

export function desktopCorsHeaders(origin?: string | null): HeadersInit {
  const allowedOrigin = origin && isDesktopOrigin(origin) ? origin : "*";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
  };
}

export function withDesktopCors(response: Response, origin?: string | null): Response {
  const headers = desktopCorsHeaders(origin);
  for (const [key, value] of Object.entries(headers)) {
    response.headers.set(key, value);
  }
  return response;
}
