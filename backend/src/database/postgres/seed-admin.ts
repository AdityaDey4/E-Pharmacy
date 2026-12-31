import * as argon2 from 'argon2';
import { PrismaClient } from '../../generated/prisma/client';

export interface AdminSeed {
  name: string;
  email: string;
  password: string;
}

export function readAdminSeed(env: NodeJS.ProcessEnv): AdminSeed {
  const name = env.ADMIN_NAME?.trim() || 'Admin';
  const email = env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = env.ADMIN_PASSWORD;

  if (!email || !password || password.length < 12) {
    throw new Error(
      'Set ADMIN_EMAIL and an ADMIN_PASSWORD of 12 or more characters',
    );
  }
  return { name, email, password };
}

/** Safe to run repeatedly. An existing account is never changed. */
export async function seedAdmin(
  prisma: Pick<PrismaClient, 'user'>,
  { name, email, password }: AdminSeed,
): Promise<'created' | 'exists'> {
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    if (existing.role !== 'ADMIN') {
      throw new Error(`${email} already belongs to a customer account`);
    }
    return 'exists';
  }

  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: await argon2.hash(password),
      role: 'ADMIN',
    },
  });
  return 'created';
}
