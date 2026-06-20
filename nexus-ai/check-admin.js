import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import 'dotenv/config';

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    const admins = await prisma.user.findMany({
      where: { isSuperAdmin: true }
    });
    
    console.log("Found admins:");
    console.log(admins.map(a => ({ email: a.email, name: a.name })));
    
    if (admins.length === 0) {
        // Let's create a super admin
        const bcrypt = require("bcryptjs");
        const password = await bcrypt.hash("admin123", 12);
        
        const newAdmin = await prisma.user.create({
            data: {
                email: "admin@nexus.ai",
                name: "Super Admin",
                password: password,
                isSuperAdmin: true
            }
        });
        console.log("Created admin:", newAdmin.email, "Password: admin123");
    }

  } catch (e) {
    console.error("ERROR:", e);
  } finally {
    process.exit(0);
  }
}

main();
