const { PrismaClient } = require('@prisma/client');

(async () => {
  const db = new PrismaClient();
  try {
    const org = await db.organization.findFirst({
      select: { id: true, name: true, llmBillingMode: true, llmProvider: true },
    });
    console.log('Organization record:', org);
  } catch (e) {
    console.error('Error querying organization:', e);
  } finally {
    await db.$disconnect();
  }
})();
