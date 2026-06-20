/**
 * Abstração de cofre de segredos — env local ou AWS Secrets Manager.
 */

import { decryptSecret, encryptSecret, isEncryptedValue, resolveSecret } from "@/lib/secrets/crypto";

export type VaultProvider = "env" | "aws";

export function getVaultProvider(): VaultProvider {
  const provider = process.env.NEXUS_VAULT_PROVIDER?.toLowerCase();
  return provider === "aws" ? "aws" : "env";
}

async function readAwsSecret(secretId: string): Promise<string | undefined> {
  if (process.env.NEXUS_VAULT_PROVIDER !== "aws") return undefined;
  try {
    // Optional dependency — only loaded when AWS vault is enabled
    const awsModule = "@aws-sdk/client-secrets-manager";
    const { SecretsManagerClient, GetSecretValueCommand } = await import(/* webpackIgnore: true */ awsModule);
    const client = new SecretsManagerClient({
      region: process.env.AWS_REGION ?? "us-east-1",
    });
    const result = await client.send(new GetSecretValueCommand({ SecretId: secretId }));
    return result.SecretString ?? undefined;
  } catch {
    return undefined;
  }
}

export async function getVaultSecret(key: string): Promise<string | undefined> {
  const provider = getVaultProvider();

  if (provider === "aws") {
    const secretId = process.env[`NEXUS_VAULT_${key}`] ?? key;
    const value = await readAwsSecret(secretId);
    if (value) return value;
  }

  return process.env[key];
}

export function encryptAtRest(plaintext: string | null | undefined): string | null {
  if (!plaintext) return null;
  if (isEncryptedValue(plaintext)) return plaintext;
  return encryptSecret(plaintext);
}

export function decryptAtRest(stored: string | null | undefined): string | null {
  if (!stored) return null;
  try {
    return decryptSecret(stored);
  } catch {
    return stored;
  }
}

export function getCoreServiceSecret(): string {
  return (
    resolveSecret(process.env.NEXUS_CORE_SERVICE_SECRET, "NEXUS_CORE_SERVICE_SECRET") ??
    resolveSecret(process.env.NEXUS_INTERNAL_SECRET, "NEXUS_INTERNAL_SECRET") ??
    "nexus-core-secret-dev"
  );
}

export async function getOrgLlmApiKey(stored: string | null | undefined): Promise<string | null> {
  if (!stored) return null;
  return decryptAtRest(stored);
}

export { encryptSecret, decryptSecret, isEncryptedValue, resolveSecret };
