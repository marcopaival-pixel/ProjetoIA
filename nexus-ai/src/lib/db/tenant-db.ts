import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { db } from "@/lib/db";
import { decryptAtRest } from "@/lib/secrets/vault";

const tenantPools = new Map<string, Pool>();
const tenantClients = new Map<string, PrismaClient>();

export async function getTenantDbRecord(organizationId: string) {
  return db.tenantDatabase.findUnique({
    where: { organizationId },
    include: {
      organization: { select: { dbIsolation: true, slug: true } },
    },
  });
}

export async function resolveTenantConnectionUrl(organizationId: string): Promise<string | null> {
  const record = await getTenantDbRecord(organizationId);
  if (!record || record.status !== "ACTIVE") return null;
  return decryptAtRest(record.connectionUrlEnc);
}

export async function getTenantPrisma(organizationId: string): Promise<PrismaClient | null> {
  const url = await resolveTenantConnectionUrl(organizationId);
  if (!url) return null;

  const cached = tenantClients.get(organizationId);
  if (cached) return cached;

  const pool = new Pool({ connectionString: url, max: 5 });
  tenantPools.set(organizationId, pool);
  const adapter = new PrismaPg(pool);
  const client = new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
  tenantClients.set(organizationId, client);
  return client;
}

export async function getDbForOrganization(organizationId: string): Promise<PrismaClient> {
  const org = await db.organization.findUnique({
    where: { id: organizationId },
    select: { dbIsolation: true },
  });

  if (org?.dbIsolation === "DEDICATED") {
    const tenantDb = await getTenantPrisma(organizationId);
    if (tenantDb) return tenantDb;
  }

  return db;
}

export async function markTenantDbHealth(organizationId: string, ok: boolean): Promise<void> {
  await db.tenantDatabase.updateMany({
    where: { organizationId },
    data: {
      lastHealthCheck: new Date(),
      status: ok ? "ACTIVE" : "FAILED",
    },
  });
}

export async function disconnectTenantClients(): Promise<void> {
  await Promise.all([...tenantClients.values()].map((c) => c.$disconnect()));
  await Promise.all([...tenantPools.values()].map((p) => p.end()));
  tenantClients.clear();
  tenantPools.clear();
}
