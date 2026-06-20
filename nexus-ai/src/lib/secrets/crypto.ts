import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

const ALGO = "aes-256-gcm";
const PREFIX = "enc:v1:";

function getMasterKey(): Buffer {
  const raw =
    process.env.NEXUS_SECRETS_MASTER_KEY ??
    process.env.NEXTAUTH_SECRET ??
    "nexus-dev-master-key-change-me";

  return createHash("sha256").update(raw).digest();
}

export function isEncryptedValue(value: string): boolean {
  return value.startsWith(PREFIX);
}

export function encryptSecret(plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGO, getMasterKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString("base64url")}:${tag.toString("base64url")}:${encrypted.toString("base64url")}`;
}

export function decryptSecret(stored: string): string {
  if (!isEncryptedValue(stored)) return stored;

  const payload = stored.slice(PREFIX.length);
  const [ivB64, tagB64, dataB64] = payload.split(":");
  if (!ivB64 || !tagB64 || !dataB64) {
    throw new Error("INVALID_ENCRYPTED_FORMAT");
  }

  const decipher = createDecipheriv(ALGO, getMasterKey(), Buffer.from(ivB64, "base64url"));
  decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64url")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function resolveSecret(value: string | undefined, envFallbackKey?: string): string | undefined {
  if (value) {
    return isEncryptedValue(value) ? decryptSecret(value) : value;
  }
  if (envFallbackKey) {
    return process.env[envFallbackKey];
  }
  return undefined;
}
