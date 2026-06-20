-- Security hardening: MFA, tenant DB isolation, TenantDatabase

-- CreateEnum
CREATE TYPE "TenantDbIsolation" AS ENUM ('SHARED', 'DEDICATED');
CREATE TYPE "TenantDbStatus" AS ENUM ('PROVISIONING', 'ACTIVE', 'FAILED', 'DEPRECATED');

-- AlterTable
ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "dbIsolation" "TenantDbIsolation" NOT NULL DEFAULT 'SHARED';

-- AlterTable
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "totpSecretEnc" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "totpEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "mfaEnforcedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE IF NOT EXISTS "TenantDatabase" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "connectionUrlEnc" TEXT NOT NULL,
    "status" "TenantDbStatus" NOT NULL DEFAULT 'PROVISIONING',
    "schemaVersion" TEXT NOT NULL DEFAULT '1',
    "lastHealthCheck" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TenantDatabase_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "TenantDatabase_organizationId_key" ON "TenantDatabase"("organizationId");
CREATE INDEX IF NOT EXISTS "TenantDatabase_status_idx" ON "TenantDatabase"("status");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'TenantDatabase_organizationId_fkey'
  ) THEN
    ALTER TABLE "TenantDatabase" ADD CONSTRAINT "TenantDatabase_organizationId_fkey"
      FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
