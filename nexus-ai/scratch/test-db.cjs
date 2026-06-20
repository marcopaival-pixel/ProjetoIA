const { db } = require('../src/lib/db');

async function test() {
  try {
    const org = await db.organization.findFirst({
      select: { id: true, name: true },
    });
    console.log('Organization:', org);
  } catch (e) {
    console.error('Error querying organization:', e);
  } finally {
    await db.$disconnect();
  }
}

test();
