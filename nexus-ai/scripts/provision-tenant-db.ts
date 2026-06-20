/**
 * Provisiona banco dedicado por tenant (Organization).
 *
 * Uso:
 *   npx tsx scripts/provision-tenant-db.ts --org-id=<cuid> --db-url=<postgresql://...>
 *   npx tsx scripts/provision-tenant-db.ts --slug=acme --create-db
 */

import { config as loadEnv } from "dotenv";
import { resolve } from "path";
import { Pool } from "pg";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

import { db } from "../src/lib/db";
import { encryptAtRest } from "../src/lib/secrets/vault";

function parseArgs() {
  const args = process.argv.slice(2);
  const map = new Map<string, string>();
  for (const arg of args) {
    const [key, value] = arg.replace(/^--/, "").split("=");
    if (key && value) map.set(key, value);
  }
  return {
    orgId: map.get("org-id"),
    slug: map.get("slug"),
    dbUrl: map.get("db-url"),
    createDb: args.includes("--create-db"),
    dbName: map.get("db-name"),
  };
}

async function createDatabaseIfNeeded(dbName: string): Promise<string> {
  const baseUrl = process.env.DATABASE_URL;
  if (!baseUrl) throw new Error("DATABASE_URL não configurado.");

  const url = new URL(baseUrl);
  const adminPool = new Pool({ connectionString: baseUrl });
  try {
    await adminPool.query(`CREATE DATABASE "${dbName}"`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!message.includes("already exists")) throw error;
  } finally {
    await adminPool.end();
  }

  url.pathname = `/${dbName}`;
  return url.toString();
}

async function main() {
  const { orgId, slug, dbUrl, createDb, dbName } = parseArgs();

  const organization = orgId
    ? await db.organization.findUnique({ where: { id: orgId } })
    : slug
      ? await db.organization.findUnique({ where: { slug } })
      : null;

  if (!organization) {
    throw new Error("Organização não encontrada. Informe --org-id ou --slug.");
  }

  let connectionUrl = dbUrl;
  if (!connectionUrl && createDb) {
    const name = dbName ?? `nexus_tenant_${organization.slug.replace(/-/g, "_")}`;
    connectionUrl = await createDatabaseIfNeeded(name);
  }

  if (!connectionUrl) {
    throw new Error("Informe --db-url ou use --create-db.");
  }

  await db.organization.update({
    where: { id: organization.id },
    data: { dbIsolation: "DEDICATED" },
  });

  await db.tenantDatabase.upsert({
    where: { organizationId: organization.id },
    create: {
      organizationId: organization.id,
      connectionUrlEnc: encryptAtRest(connectionUrl)!,
      status: "ACTIVE",
    },
    update: {
      connectionUrlEnc: encryptAtRest(connectionUrl)!,
      status: "ACTIVE",
      lastHealthCheck: new Date(),
    },
  });

  console.log(`[TENANT_DB] Provisionado para org=${organization.slug} (${organization.id})`);
}

main()
  .catch((error) => {
    console.error("[TENANT_DB]", error);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
