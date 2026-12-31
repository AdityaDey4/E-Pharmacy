import { readAdminSeed, seedAdmin } from './seed-admin';

const admin = {
  name: 'Admin',
  email: 'admin@example.com',
  password: 'long-enough-password',
};

describe('admin seed', () => {
  const user = { findUnique: jest.fn(), create: jest.fn() };
  const prisma = { user } as unknown as Parameters<typeof seedAdmin>[0];

  beforeEach(() => jest.resetAllMocks());

  it('creates the admin once', async () => {
    await expect(seedAdmin(prisma, admin)).resolves.toBe('created');

    user.findUnique.mockResolvedValue({ role: 'ADMIN' });
    await expect(seedAdmin(prisma, admin)).resolves.toBe('exists');
    expect(user.create).toHaveBeenCalledTimes(1);
  });

  it('will not take over a customer account', async () => {
    user.findUnique.mockResolvedValue({ role: 'CUSTOMER' });
    await expect(seedAdmin(prisma, admin)).rejects.toThrow('customer');
  });

  it('refuses a short password', () => {
    expect(() =>
      readAdminSeed({ ADMIN_EMAIL: 'a@example.com', ADMIN_PASSWORD: 'short' }),
    ).toThrow('12');
  });
});
