import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import type { DesktopChannelValue } from "@/lib/desktop/channel";
import { parseDesktopChannel } from "@/lib/desktop/channel";
import {
  getDesktopChildAIAccess,
  resolveDesktopChildAISelection,
  type EligibleDesktopChildAI,
} from "@/lib/desktop/child-ai-access";
import { getDesktopMotherOrganization } from "@/lib/desktop/platform-org";
import {
  createAccessToken,
  createRefreshToken,
  getAccessTokenTtlSeconds,
  getRefreshTokenExpiry,
  hashRefreshToken,
} from "@/lib/desktop/tokens";

export type DeviceAuthResult = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  channel: DesktopChannelValue;
  user: { id: string; name: string | null; email: string };
  organization: { id: string; name: string; slug: string };
  role: string;
  childAIId: string | null;
  childAISelection?: {
    canChoose: boolean;
    eligibleCount: number;
  };
};

export type DesktopAuthResponse =
  | { status: "ok"; session: DeviceAuthResult }
  | { status: "select_child_ai"; message: string; eligibleChildAIs: EligibleDesktopChildAI[] }
  | { status: "blocked"; message: string };

async function resolveMembership(userId: string, organizationId?: string) {
  if (organizationId) {
    return db.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId, userId } },
      include: {
        organization: { select: { id: true, name: true, slug: true } },
        user: { select: { id: true, name: true, email: true, isSuperAdmin: true } },
      },
    });
  }

  return db.organizationMember.findFirst({
    where: { userId },
    include: {
      organization: { select: { id: true, name: true, slug: true } },
      user: { select: { id: true, name: true, email: true, isSuperAdmin: true } },
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function authenticateDesktopUser(params: {
  email: string;
  password: string;
  deviceId: string;
  deviceName?: string;
  organizationId?: string;
  channel?: DesktopChannelValue;
  childAIId?: string;
}): Promise<DesktopAuthResponse | null> {
  const channel = params.channel ?? "CHILD";
  const user = await db.user.findUnique({ where: { email: params.email } });
  if (!user?.password) return null;

  const valid = await bcrypt.compare(params.password, user.password);
  if (!valid) return null;

  if (channel === "MOTHER") {
    if (!user.isSuperAdmin) return null;
    const platformOrg = await getDesktopMotherOrganization();
    return {
      status: "ok",
      session: await issueDeviceTokens({
        userId: user.id,
        organizationId: platformOrg.id,
        role: "SUPER_ADMIN",
        childAIId: null,
        deviceId: params.deviceId,
        deviceName: params.deviceName,
        channel: "MOTHER",
        isSuperAdmin: true,
        user: { id: user.id, name: user.name, email: user.email },
        organization: {
          id: platformOrg.id,
          name: platformOrg.name,
          slug: platformOrg.slug,
        },
      }),
    };
  }

  if (user.isSuperAdmin) return null;

  const membership = await resolveMembership(user.id, params.organizationId);
  if (!membership) return null;

  const access = await getDesktopChildAIAccess(membership.organizationId);
  const selection = resolveDesktopChildAISelection({
    access,
    requestedChildAIId: params.childAIId,
    preferredChildAIId: membership.preferredDesktopChildAIId,
  });

  if (!selection.ok) {
    if (selection.code === "SELECTION_REQUIRED") {
      return {
        status: "select_child_ai",
        message: selection.message,
        eligibleChildAIs: selection.eligibleChildAIs,
      };
    }
    return { status: "blocked", message: selection.message };
  }

  if (params.childAIId && params.childAIId === selection.childAIId) {
    await db.organizationMember.update({
      where: {
        organizationId_userId: {
          organizationId: membership.organizationId,
          userId: user.id,
        },
      },
      data: { preferredDesktopChildAIId: selection.childAIId },
    });
  }

  return {
    status: "ok",
    session: await issueDeviceTokens({
      userId: user.id,
      organizationId: membership.organizationId,
      role: membership.role,
      childAIId: selection.childAIId,
      deviceId: params.deviceId,
      deviceName: params.deviceName,
      channel: "CHILD",
      isSuperAdmin: false,
      user: { id: user.id, name: user.name, email: user.email },
      organization: {
        id: membership.organization.id,
        name: membership.organization.name,
        slug: membership.organization.slug,
      },
      childAISelection: {
        canChoose: access.canChooseChildAI,
        eligibleCount: access.eligibleChildAIs.length,
      },
    }),
  };
}

export async function issueDeviceTokens(params: {
  userId: string;
  organizationId: string;
  role: string;
  childAIId: string | null;
  deviceId: string;
  deviceName?: string;
  channel: DesktopChannelValue;
  isSuperAdmin?: boolean;
  user: { id: string; name: string | null; email: string };
  organization: { id: string; name: string; slug: string };
  childAISelection?: DeviceAuthResult["childAISelection"];
}): Promise<DeviceAuthResult> {
  const refreshToken = createRefreshToken();
  const refreshTokenHash = hashRefreshToken(refreshToken);

  await db.desktopDevice.upsert({
    where: {
      userId_deviceId_channel: {
        userId: params.userId,
        deviceId: params.deviceId,
        channel: params.channel,
      },
    },
    create: {
      userId: params.userId,
      organizationId: params.organizationId,
      deviceId: params.deviceId,
      deviceName: params.deviceName,
      channel: params.channel,
      childAIId: params.childAIId,
      refreshTokenHash,
      expiresAt: getRefreshTokenExpiry(),
    },
    update: {
      organizationId: params.organizationId,
      deviceName: params.deviceName,
      childAIId: params.childAIId,
      refreshTokenHash,
      expiresAt: getRefreshTokenExpiry(),
      revokedAt: null,
      lastSeenAt: new Date(),
    },
  });

  const accessToken = createAccessToken({
    sub: params.userId,
    orgId: params.organizationId,
    role: params.role,
    deviceId: params.deviceId,
    childAIId: params.childAIId,
    channel: params.channel,
    isSuperAdmin: params.isSuperAdmin,
  });

  return {
    accessToken,
    refreshToken,
    expiresIn: getAccessTokenTtlSeconds(),
    channel: params.channel,
    user: params.user,
    organization: params.organization,
    role: params.role,
    childAIId: params.childAIId,
    childAISelection: params.childAISelection,
  };
}

export async function refreshDesktopTokens(params: {
  refreshToken: string;
  deviceId: string;
  channel?: DesktopChannelValue;
}): Promise<DesktopAuthResponse | null> {
  const channel = params.channel ?? "CHILD";
  const refreshTokenHash = hashRefreshToken(params.refreshToken);
  const device = await db.desktopDevice.findFirst({
    where: {
      deviceId: params.deviceId,
      channel,
      refreshTokenHash,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    include: {
      user: { select: { id: true, name: true, email: true, isSuperAdmin: true } },
      organization: { select: { id: true, name: true, slug: true } },
    },
  });
  if (!device) return null;

  if (channel === "MOTHER") {
    if (!device.user.isSuperAdmin) return null;
    return {
      status: "ok",
      session: await issueDeviceTokens({
        userId: device.userId,
        organizationId: device.organizationId,
        role: "SUPER_ADMIN",
        childAIId: null,
        deviceId: device.deviceId,
        deviceName: device.deviceName ?? undefined,
        channel: "MOTHER",
        isSuperAdmin: true,
        user: device.user,
        organization: device.organization,
      }),
    };
  }

  const membership = await db.organizationMember.findUnique({
    where: {
      organizationId_userId: {
        organizationId: device.organizationId,
        userId: device.userId,
      },
    },
  });
  if (!membership) return null;

  const access = await getDesktopChildAIAccess(device.organizationId);
  const selection = resolveDesktopChildAISelection({
    access,
    requestedChildAIId: device.childAIId,
    preferredChildAIId: membership.preferredDesktopChildAIId,
    existingChildAIId: device.childAIId,
  });

  if (!selection.ok) {
    if (selection.code === "SELECTION_REQUIRED") {
      return {
        status: "select_child_ai",
        message: selection.message,
        eligibleChildAIs: selection.eligibleChildAIs,
      };
    }
    return { status: "blocked", message: selection.message };
  }

  return {
    status: "ok",
    session: await issueDeviceTokens({
      userId: device.userId,
      organizationId: device.organizationId,
      role: membership.role,
      childAIId: selection.childAIId,
      deviceId: device.deviceId,
      deviceName: device.deviceName ?? undefined,
      channel: "CHILD",
      isSuperAdmin: false,
      user: device.user,
      organization: device.organization,
      childAISelection: {
        canChoose: access.canChooseChildAI,
        eligibleCount: access.eligibleChildAIs.length,
      },
    }),
  };
}

export async function revokeDesktopDevice(
  userId: string,
  deviceId: string,
  channel?: DesktopChannelValue
): Promise<boolean> {
  const result = await db.desktopDevice.updateMany({
    where: {
      userId,
      deviceId,
      ...(channel ? { channel } : {}),
      revokedAt: null,
    },
    data: { revokedAt: new Date() },
  });
  return result.count > 0;
}

export async function listUserOrganizations(userId: string) {
  const memberships = await db.organizationMember.findMany({
    where: { userId },
    include: {
      organization: { select: { id: true, name: true, slug: true, plan: true } },
    },
    orderBy: { createdAt: "asc" },
  });
  return memberships.map((m) => ({
    organizationId: m.organizationId,
    role: m.role,
    organization: m.organization,
  }));
}

export function parseAuthChannel(body: Record<string, unknown>): DesktopChannelValue {
  return parseDesktopChannel(body.channel);
}
