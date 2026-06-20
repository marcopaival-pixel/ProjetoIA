import { PrismaClient } from '@prisma/client';
const db = new PrismaClient();
db.user.findFirst().then(console.log).catch(console.error);
