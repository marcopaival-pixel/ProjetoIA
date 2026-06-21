import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

if (process.env.NODE_ENV === "production") {
  const masterKey = process.env.NEXUS_SECRETS_MASTER_KEY;
  if (!masterKey || masterKey === "nexus-dev-master-key-change-me") {
    throw new Error("FATAL: NEXUS_SECRETS_MASTER_KEY is not defined or is using the development default in production!");
  }
  const coreSecret = process.env.NEXUS_CORE_SERVICE_SECRET;
  if (!coreSecret || coreSecret === "nexus-core-secret-dev") {
    throw new Error("FATAL: NEXUS_CORE_SERVICE_SECRET is not defined or is using the development default in production!");
  }
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

const REQUIRED_DELEGATES = [
  "adminAccessSession",
  "adminAuditLog",
  "gatewayAuditLog",
  "desktopRelease",
] as const;

function isPrismaClientComplete(client: PrismaClient): boolean {
  return REQUIRED_DELEGATES.every((key) => key in client);
}

function getPrismaClient(): PrismaClient {
  const cached = globalForPrisma.prisma;
  if (cached && isPrismaClientComplete(cached)) {
    return cached;
  }

  const client = createPrismaClient();
  globalForPrisma.prisma = client;
  return client;
}

export const db = getPrismaClient();
