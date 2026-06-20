import { config } from 'dotenv';
config({ path: '.env.local' });
import { db } from './src/lib/db';

async function main() {
  const users = await db.user.findMany({
    where: { isSuperAdmin: true }
  });
  console.log(users.map(u => ({ email: u.email, name: u.name, id: u.id, isSuperAdmin: u.isSuperAdmin })));
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await db.$disconnect();
  });
