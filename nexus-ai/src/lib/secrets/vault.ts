/**
 * Abstração de cofre de segredos — env local, AWS Secrets Manager ou HashiCorp Vault.
 */

import { decryptSecret, encryptSecret, isEncryptedValue, resolveSecret } from "@/lib/secrets/crypto";

export type VaultProvider = "env" | "aws" | "vault";

export function getVaultProvider(): VaultProvider {
  const provider = process.env.NEXUS_VAULT_PROVIDER?.toLowerCase();
  if (provider === "aws") return "aws";
  if (provider === "vault") return "vault";
  return "env";
}

async function readAwsSecret(secretId: string): Promise<string | undefined> {
  if (process.env.NEXUS_VAULT_PROVIDER !== "aws") return undefined;
  try {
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

async function readHashiCorpVaultSecret(key: string): Promise<string | undefined> {
  const vaultAddr = process.env.NEXUS_VAULT_ADDR || "http://127.0.0.1:8200";
  const vaultToken = process.env.NEXUS_VAULT_TOKEN;
  if (!vaultToken) return undefined;

  try {
    // KV v2 padrão do Vault: /v1/secret/data/<key>
    const path = key.includes("/") ? key : `secret/data/${key}`;
    const url = `${vaultAddr}/v1/${path}`;

    const res = await fetch(url, {
      headers: {
        "X-Vault-Token": vaultToken,
      },
    });

    if (!res.ok) return undefined;
    const json = await res.json() as any;

    // Tenta resolver KV v2 (json.data.data[key]) e KV v1 (json.data[key])
    const dataKey = key.split("/").pop() ?? key;
    return json.data?.data?.[dataKey] ?? json.data?.[dataKey] ?? json.data?.value ?? undefined;
  } catch (error) {
    console.error("[HASHICORP_VAULT_ERROR]", error);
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

  if (provider === "vault") {
    const value = await readHashiCorpVaultSecret(key);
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
