import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import 'dotenv/config';

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });
  try {
    const org = await prisma.organization.create({
        data: {
          name: "Meu Ecossistema",
          slug: "test-slug-" + Date.now(),
          plan: "STARTER",
          members: {
            // We need a valid userId to test, let's just create a test user first or skip it.
          },
        },
      });
      console.log("SUCCESS:", org);
  } catch (e) {
    console.error("ERROR:", e);
  } finally {
    process.exit(0);
  }
}
main();
