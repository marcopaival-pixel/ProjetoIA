import { generateSecret, generateURI, verifySync } from "otplib";
import { db } from "@/lib/db";
import { decryptAtRest, encryptAtRest } from "@/lib/secrets/vault";
import type { HostPortal } from "@/lib/security/host-portal";
import { portalRequiresMfa } from "@/lib/security/host-portal";

export function generateTotpSecret(): string {
  return generateSecret();
}

export function getTotpUri(email: string, secret: string): string {
  const issuer = process.env.NEXUS_MFA_ISSUER ?? "Nexus Athenas";
  return generateURI({
    issuer,
    label: email,
    secret,
  });
}

export function verifyTotpCode(secret: string, code: string): boolean {
  const normalized = code.replace(/\s/g, "");
  if (!/^\d{6}$/.test(normalized)) return false;

  const result = verifySync({ secret, token: normalized });
  return result.valid;
}

export async function userRequiresMfa(
  userId: string,
  portal: HostPortal
): Promise<boolean> {
  if (!portalRequiresMfa(portal)) return false;

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { isSuperAdmin: true, totpEnabled: true },
  });

  return Boolean(user?.isSuperAdmin && user?.totpEnabled);
}

export async function getUserTotpSecret(userId: string): Promise<string | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { totpSecretEnc: true },
  });
  return decryptAtRest(user?.totpSecretEnc ?? null);
}

export async function savePendingTotpSecret(userId: string, secret: string): Promise<void> {
  await db.user.update({
    where: { id: userId },
    data: { totpSecretEnc: encryptAtRest(secret) },
  });
}

export async function enableTotp(userId: string, secret: string, code: string): Promise<boolean> {
  if (!verifyTotpCode(secret, code)) return false;

  await db.user.update({
    where: { id: userId },
    data: {
      totpEnabled: true,
      totpSecretEnc: encryptAtRest(secret),
      mfaEnforcedAt: new Date(),
    },
  });
  return true;
}

export async function disableTotp(userId: string): Promise<void> {
  await db.user.update({
    where: { id: userId },
    data: {
      totpEnabled: false,
      totpSecretEnc: null,
      mfaEnforcedAt: null,
    },
  });
}

export async function verifyUserTotp(userId: string, code: string): Promise<boolean> {
  const secret = await getUserTotpSecret(userId);
  if (!secret) return false;
  return verifyTotpCode(secret, code);
}

export function isMfaRequiredForPortal(
  isSuperAdmin: boolean,
  totpEnabled: boolean,
  portal: HostPortal
): boolean {
  return Boolean(isSuperAdmin && totpEnabled && portalRequiresMfa(portal));
}
