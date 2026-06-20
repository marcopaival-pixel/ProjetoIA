import dotenv from 'dotenv';
dotenv.config();

import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

try {
  // 1. Create SyncStatus enum if not exists
  await pool.query(`
    DO $$ 
    BEGIN 
      IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'SyncStatus') THEN
        CREATE TYPE "SyncStatus" AS ENUM ('SYNCED', 'PENDING', 'CONFLICT');
      END IF;
    END $$;
  `);
  console.log("Enum 'SyncStatus' checked/created.");

  // 2. Add columns to UsageLog
  await pool.query(`
    ALTER TABLE "UsageLog" ADD COLUMN IF NOT EXISTS "localId" text;
    ALTER TABLE "UsageLog" ADD COLUMN IF NOT EXISTS "syncStatus" "SyncStatus" NOT NULL DEFAULT 'SYNCED';
    ALTER TABLE "UsageLog" ADD COLUMN IF NOT EXISTS "lastSyncAt" timestamp without time zone;
  `);
  console.log("Columns 'localId', 'syncStatus', 'lastSyncAt' added/verified in 'UsageLog' table.");
} catch (error) {
  console.error("DDL statements failed:", error);
} finally {
  await pool.end();
}
