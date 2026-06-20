import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForCore = globalThis as unknown as {
  nexusCorePrisma: PrismaClient | undefined;
};

function createCoreClient(connectionString: string) {
  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

/**
 * Banco físico do núcleo Nexus (Fase 3).
 * Fallback para DATABASE_URL quando NEXUS_CORE_DATABASE_URL não está definido.
 */
export function getNexusCoreDb(): PrismaClient {
  const connectionString =
    process.env.NEXUS_CORE_DATABASE_URL ?? process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("NEXUS_CORE_DATABASE_URL ou DATABASE_URL é obrigatório.");
  }

  if (process.env.NODE_ENV !== "production") {
    if (!globalForCore.nexusCorePrisma) {
      globalForCore.nexusCorePrisma = createCoreClient(connectionString);
    }
    return globalForCore.nexusCorePrisma;
  }

  return createCoreClient(connectionString);
}

export function isNexusCoreDbIsolated(): boolean {
  const coreUrl = process.env.NEXUS_CORE_DATABASE_URL;
  const saasUrl = process.env.DATABASE_URL;
  return Boolean(coreUrl && saasUrl && coreUrl !== saasUrl);
}
