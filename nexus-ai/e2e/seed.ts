import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

dotenv.config({ path: ".env.local" });
dotenv.config();

const STARTER_LIMITS = {
  childAIs: 2,
  documents: 50,
  users: 5,
  tokensPerMonth: 500_000,
  voiceMinutesPerMonth: 30,
  integrations: 2,
  knowledgeBases: 2,
  storageGB: 1,
};

export const E2E_USERS = {
  owner: { email: "owner@e2e.test", password: "E2eTest123!", name: "Owner E2E" },
  viewer: { email: "viewer@e2e.test", password: "E2eTest123!", name: "Viewer E2E" },
  superAdmin: { email: "super@e2e.test", password: "E2eTest123!", name: "Super Admin E2E" },
  delinquent: { email: "delinquent@e2e.test", password: "E2eTest123!", name: "Delinquent E2E" },
  client: { email: "client@e2e.test", password: "E2eTest123!", name: "Client Owner E2E" },
} as const;

export const E2E_ORGS = {
  owner: "Academia E2E Owner",
  client: "Academia Corpo Forte E2E",
  delinquent: "Academia Inadimplente E2E",
} as const;

function createDb() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

export async function seedE2EDatabase() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required for E2E seed");
  }

  const db = createDb();
  const passwordHash = await bcrypt.hash(E2E_USERS.owner.password, 12);
  const emails = Object.values(E2E_USERS).map((user) => user.email);

  await db.adminAuditLog.deleteMany({
    where: { adminUser: { email: { in: emails } } },
  });
  await db.adminAccessSession.deleteMany({
    where: { adminUser: { email: { in: emails } } },
  });

  const existingUsers = await db.user.findMany({ where: { email: { in: emails } } });
  const userIds = existingUsers.map((user) => user.id);

  if (userIds.length) {
    // Encontrar organizações dos usuários antes de limpar as relações
    const userOrgs = await db.organization.findMany({
      where: { members: { some: { userId: { in: userIds } } } },
      select: { id: true },
    });
    const orgIds = userOrgs.map((o) => o.id);

    if (orgIds.length) {
      await db.subscription.deleteMany({ where: { organizationId: { in: orgIds } } });
      await db.childAI.deleteMany({ where: { organizationId: { in: orgIds } } });
      await db.organizationMember.deleteMany({ where: { organizationId: { in: orgIds } } });
      await db.organization.deleteMany({ where: { id: { in: orgIds } } });
    }

    // Limpar por slug caso existam organizações órfãs sem membros correspondentes
    await db.organization.deleteMany({
      where: {
        slug: {
          in: ["academia-e2e-owner", "academia-corpo-forte-e2e", "academia-inadimplente-e2e"],
        },
      },
    });

    await db.organizationMember.deleteMany({ where: { userId: { in: userIds } } });
    await db.user.deleteMany({ where: { id: { in: userIds } } });
  }

  const motherExists = await db.motherAI.findFirst();
  if (!motherExists) {
    await db.motherAI.create({
      data: { name: "Nexus AI", description: "IA Mãe central", model: "gpt-4o" },
    });
  }

  const owner = await db.user.create({
    data: {
      email: E2E_USERS.owner.email,
      name: E2E_USERS.owner.name,
      password: passwordHash,
    },
  });

  const ownerOrg = await db.organization.create({
    data: {
      name: E2E_ORGS.owner,
      slug: "academia-e2e-owner",
      plan: "STARTER",
      members: { create: { userId: owner.id, role: "OWNER" } },
      subscription: {
        create: {
          plan: "STARTER",
          status: "ACTIVE",
          limits: STARTER_LIMITS,
        },
      },
      childAIs: {
        create: {
          name: "Athena Gym AI",
          slug: "athena-gym-ai",
          segment: "Academia",
          systemPrompt: "Você é a Athena Gym AI.",
          primaryColor: "#6366f1",
          avatarType: "SPHERE",
        },
      },
    },
  });

  const viewer = await db.user.create({
    data: {
      email: E2E_USERS.viewer.email,
      name: E2E_USERS.viewer.name,
      password: passwordHash,
    },
  });

  await db.organizationMember.create({
    data: {
      organizationId: ownerOrg.id,
      userId: viewer.id,
      role: "VIEWER",
    },
  });

  const clientOwner = await db.user.create({
    data: {
      email: E2E_USERS.client.email,
      name: E2E_USERS.client.name,
      password: passwordHash,
    },
  });

  const clientOrg = await db.organization.create({
    data: {
      name: E2E_ORGS.client,
      slug: "academia-corpo-forte-e2e",
      plan: "PROFESSIONAL",
      members: { create: { userId: clientOwner.id, role: "OWNER" } },
      subscription: {
        create: {
          plan: "PROFESSIONAL",
          status: "ACTIVE",
          limits: STARTER_LIMITS,
        },
      },
    },
  });

  await db.user.create({
    data: {
      email: E2E_USERS.superAdmin.email,
      name: E2E_USERS.superAdmin.name,
      password: passwordHash,
      isSuperAdmin: true,
    },
  });

  const delinquent = await db.user.create({
    data: {
      email: E2E_USERS.delinquent.email,
      name: E2E_USERS.delinquent.name,
      password: passwordHash,
    },
  });

  const delinquentOrg = await db.organization.create({
    data: {
      name: E2E_ORGS.delinquent,
      slug: "academia-inadimplente-e2e",
      plan: "STARTER",
      members: { create: { userId: delinquent.id, role: "OWNER" } },
      subscription: {
        create: {
          plan: "STARTER",
          status: "PAST_DUE",
          limits: STARTER_LIMITS,
        },
      },
    },
  });

  await db.$disconnect();

  return {
    ownerOrgId: ownerOrg.id,
    clientOrgId: clientOrg.id,
    delinquentOrgId: delinquentOrg.id,
  };
}

function isSeedCliEntry(): boolean {
  const entry = process.argv[1]?.replace(/\\/g, "/") ?? "";
  return entry.endsWith("e2e/seed.ts") || entry.endsWith("/seed.ts");
}

if (isSeedCliEntry()) {
  seedE2EDatabase()
    .then((result) => {
      console.log("E2E seed concluído:", result);
    })
    .catch((error) => {
      console.error("E2E seed falhou:", error);
      process.exit(1);
    });
}
