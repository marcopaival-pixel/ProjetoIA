import { db } from '../src/lib/db';

(async () => {
  try {
    const cols = await db.$queryRaw`SELECT column_name FROM information_schema.columns WHERE table_name = 'Organization' ORDER BY ordinal_position`;
    console.log('Organization columns:', cols);
  } catch (e) {
    console.error('Error querying columns:', e);
  } finally {
    await db.$disconnect();
  }
})();
