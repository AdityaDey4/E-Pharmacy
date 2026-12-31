import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { readAdminSeed, seedAdmin } from '../src/database/postgres/seed-admin';
import { PrismaClient } from '../src/generated/prisma/client';

async function main() {
  const admin = readAdminSeed(process.env);
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });

  try {
    const result = await seedAdmin(prisma, admin);
    console.log(`Admin ${admin.email}: ${result}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
