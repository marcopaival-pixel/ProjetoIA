import { createHmac, randomBytes, timingSafeEqual } from "crypto";

const ACCESS_TOKEN_TTL_MS = 15 * 60 * 1000;
const REFRESH_TOKEN_TTL_DAYS = 90;

import type { DesktopChannelValue } from "@/lib/desktop/channel";

export type DesktopAccessPayload = {
  sub: string;
  orgId: string;
  role: string;
  deviceId: string;
  childAIId: string | null;
  channel: DesktopChannelValue;
  isSuperAdmin?: boolean;
};

function getSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is not configured");
  return secret;
}

function sign(body: string): string {
  return createHmac("sha256", getSecret()).update(body).digest("base64url");
}

export function createAccessToken(payload: Omit<DesktopAccessPayload, "exp">): string {
  const exp = Date.now() + ACCESS_TOKEN_TTL_MS;
  const body = Buffer.from(JSON.stringify({ ...payload, exp }), "utf8").toString("base64url");
  return `${body}.${sign(body)}`;
}

export function verifyAccessToken(token: string): DesktopAccessPayload | null {
  try {
    const [body, signature] = token.split(".");
    if (!body || !signature) return null;

    const expected = sign(body);
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) return null;

    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as DesktopAccessPayload & {
      exp: number;
    };
    if (!parsed.sub || !parsed.orgId || !parsed.exp || Date.now() > parsed.exp) return null;

    return {
      sub: parsed.sub,
      orgId: parsed.orgId,
      role: parsed.role,
      deviceId: parsed.deviceId,
      childAIId: parsed.childAIId ?? null,
      channel: parsed.channel === "MOTHER" ? "MOTHER" : "CHILD",
      isSuperAdmin: parsed.isSuperAdmin === true,
    };
  } catch {
    return null;
  }
}

export function createRefreshToken(): string {
  return randomBytes(48).toString("base64url");
}

export function hashRefreshToken(token: string): string {
  return createHmac("sha256", getSecret()).update(token).digest("hex");
}

export function getRefreshTokenExpiry(): Date {
  const date = new Date();
  date.setDate(date.getDate() + REFRESH_TOKEN_TTL_DAYS);
  return date;
}

export function getAccessTokenTtlSeconds(): number {
  return Math.floor(ACCESS_TOKEN_TTL_MS / 1000);
}
