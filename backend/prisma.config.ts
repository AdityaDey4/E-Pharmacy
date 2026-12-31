import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // Empty fallback so `prisma generate` works before .env exists.
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
