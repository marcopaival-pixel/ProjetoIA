import { execSync } from "node:child_process";
import { config as loadEnv } from "dotenv";
import { resolve } from "node:path";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

const coreUrl =
  process.env.NEXUS_CORE_DATABASE_URL ??
  "postgresql://nexus:nexus_core_password@localhost:5433/nexus_core";

console.log("[db:core:push] Applying schema to Nexus Core database...");
execSync("npx prisma db push", {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: coreUrl },
});
console.log("[db:core:push] Done.");
