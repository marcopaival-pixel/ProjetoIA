import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import "dotenv/config";

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });
  try {
    const count = await prisma.motherAI.count();
    console.log("Current MotherAI count:", count);
    if (count === 0) {
      const created = await prisma.motherAI.create({
        data: {
          name: "Athenas IA Mãe",
          description: "Supervisora Central do Ecossistema Nexus",
          systemPrompt: "Você é Athenas, a IA Mãe do ecossistema.",
          model: "gpt-4o",
          isActive: true,
          status: "NORMAL",
          avatarColor: "#00f0ff",
        },
      });
      console.log("Seeded MotherAI:", created);
    } else {
      const first = await prisma.motherAI.findFirst();
      console.log("Existing MotherAI:", first);
    }
  } catch (error) {
    console.error("Error checking MotherAI:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
