import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/database/postgres/prisma.service';

const run = `e2e-profile-${Date.now()}`;
const password = 'a-long-test-password';
const address = {
  recipientName: 'Asha Rao',
  phone: '+919800000000',
  line1: '12 Park Street',
  city: 'Kolkata',
  state: 'West Bengal',
  postalCode: '700001',
};

type Address = { id: string; isDefault: boolean; line2: string | null };
type Body = { data: Address & { items: Address[] } };

// Needs the databases from docker-compose.yml, with migrations applied.
describe('Profile and addresses (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let asha: string;
  let ben: string;

  const call = (
    method: 'get' | 'post' | 'patch' | 'delete',
    path: string,
    cookie: string,
  ) =>
    request(app.getHttpServer())
      [method](`/api/v1${path}`)
      .set('Cookie', cookie);

  async function signUp(name: string) {
    const email = `${run}-${name}@example.com`;
    const server = app.getHttpServer();
    await request(server)
      .post('/api/v1/auth/register')
      .send({ name, email, password })
      .expect(201);
    const res = await request(server)
      .post('/api/v1/auth/login')
      .send({ email, password })
      .expect(200);
    return res.headers['set-cookie'][0].split(';')[0];
  }

  const add = async (cookie: string, extra: object = {}) => {
    const res = await call('post', '/addresses', cookie)
      .send({ ...address, ...extra })
      .expect(201);
    return (res.body as Body).data;
  };

  const list = async (cookie: string) => {
    const res = await call('get', '/addresses', cookie).expect(200);
    return (res.body as Body).data.items;
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    asha = await signUp('asha');
    ben = await signUp('ben');
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { startsWith: run } } });
    await app.close();
  });

  it('shows the profile without a hash and updates name and phone', async () => {
    const res = await call('patch', '/users/me', asha)
      .send({ name: 'Asha R', phone: '+919811111111' })
      .expect(200);
    expect(res.body).toMatchObject({
      data: { name: 'Asha R', phone: '+919811111111' },
    });

    const read = await call('get', '/users/me', asha).expect(200);
    expect(JSON.stringify(read.body)).not.toMatch(/password/i);
  });

  it.each([
    [{ role: 'ADMIN' }],
    [{ status: 'INACTIVE' }],
    [{ email: 'other@example.com' }],
    [{ name: null }],
  ])('refuses the profile change %j', async (change) => {
    await call('patch', '/users/me', asha).send(change).expect(400);
  });

  it('keeps one default through add, switch and delete', async () => {
    const first = await add(asha);
    const second = await add(asha);
    expect([first.isDefault, second.isDefault]).toEqual([true, false]);

    await call('patch', `/addresses/${second.id}/default`, asha).expect(200);
    let items = await list(asha);
    expect(items.filter((a) => a.isDefault).map((a) => a.id)).toEqual([
      second.id,
    ]);

    await call('delete', `/addresses/${second.id}`, asha).expect(200);
    items = await list(asha);
    expect(items).toMatchObject([{ id: first.id, isDefault: true }]);
  });

  it('hides addresses from other users', async () => {
    const mine = await add(asha);
    const path = `/addresses/${mine.id}`;

    await call('patch', path, ben).send({ city: 'Delhi' }).expect(404);
    await call('patch', `${path}/default`, ben).expect(404);
    await call('delete', path, ben).expect(404);
    expect(await list(ben)).toEqual([]);
    expect((await list(asha)).map((a) => a.id)).toContain(mine.id);
  });

  it('validates input and lets optional text be cleared', async () => {
    const saved = await add(asha, { line2: 'Flat 4B' });
    const path = `/addresses/${saved.id}`;

    await call('patch', path, asha).send({ city: null }).expect(400);
    await call('patch', path, asha).send({ isDefault: true }).expect(400);
    await call('patch', path, asha).send({ postalCode: '12' }).expect(400);
    await call('patch', '/addresses/not-a-uuid', asha).send({}).expect(400);

    const res = await call('patch', path, asha)
      .send({ line2: null })
      .expect(200);
    expect((res.body as Body).data.line2).toBeNull();
  });

  it('keeps one default when requests arrive together', async () => {
    const cookie = await signUp('cara');
    await Promise.all(
      Array.from({ length: 5 }, () => add(cookie, { isDefault: true })),
    );
    const items = await list(cookie);
    expect(items).toHaveLength(5);
    expect(items.filter((a) => a.isDefault)).toHaveLength(1);
  });

  it('refuses admins on customer addresses', async () => {
    await prisma.user.update({
      where: { email: `${run}-ben@example.com` },
      data: { role: 'ADMIN' },
    });
    await call('get', '/addresses', ben).expect(403);
  });
});
