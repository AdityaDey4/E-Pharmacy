import { Controller, Get, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { Roles } from '../src/common/decorators/roles.decorator';
import { PrismaService } from '../src/database/postgres/prisma.service';

// No admin route exists yet, so the guards are tested with these.
@Controller('test')
class GuardTestController {
  @Get('signed-in')
  signedIn() {
    return 'ok';
  }

  @Roles('ADMIN')
  @Get('admin')
  admin() {
    return 'ok';
  }
}

const run = `e2e-${Date.now()}`;
const password = 'a-long-test-password';

type Body = { data: Record<string, unknown> & Array<{ field?: string }> };

async function createApp(throttle: boolean) {
  const builder = Test.createTestingModule({
    imports: [AppModule],
    controllers: [GuardTestController],
  });
  if (!throttle) {
    builder.overrideGuard(ThrottlerGuard).useValue({ canActivate: () => true });
  }
  const app: INestApplication<App> = (
    await builder.compile()
  ).createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}

// Needs the databases from docker-compose.yml, with migrations applied.
describe('Authentication (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const email = `${run}@example.com`;

  const register = (body: object) =>
    request(app.getHttpServer()).post('/api/v1/auth/register').send(body);
  const login = (body: object) =>
    request(app.getHttpServer()).post('/api/v1/auth/login').send(body);
  const get = (path: string, cookie?: string) => {
    const req = request(app.getHttpServer()).get(`/api/v1/test/${path}`);
    return cookie ? req.set('Cookie', cookie) : req;
  };
  const cookieFor = async () => {
    const res = await login({ email, password });
    return res.headers['set-cookie'][0].split(';')[0];
  };

  beforeAll(async () => {
    app = await createApp(false);
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { startsWith: run } } });
    await app.close();
  });

  it('registers a customer and stores only a hash', async () => {
    const res = await register({
      name: ' Asha ',
      email: email.toUpperCase(),
      password,
    });

    expect(res.status).toBe(201);
    expect((res.body as Body).data).toMatchObject({
      email,
      name: 'Asha',
      role: 'CUSTOMER',
    });
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);

    const saved = await prisma.user.findUniqueOrThrow({ where: { email } });
    expect(saved.passwordHash).toMatch(/^\$argon2/);
  });

  it('refuses a chosen role', async () => {
    const res = await register({
      name: 'Mallory',
      email: `${run}-admin@example.com`,
      password,
      role: 'ADMIN',
    });
    expect(res.status).toBe(400);
    expect((res.body as Body).data[0].field).toBe('role');
  });

  it('returns 409 for a duplicate email', async () => {
    const res = await register({ name: 'Asha', email, password });
    expect(res.status).toBe(409);
  });

  it('gives the same 401 for a wrong password and an unknown email', async () => {
    const wrong = await login({ email, password: 'not-the-password' });
    const unknown = await login({
      email: `${run}-nobody@example.com`,
      password,
    });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
  });

  it('sets a cookie that scripts cannot read, with no token in the body', async () => {
    const res = await login({ email, password });
    const cookie = res.headers['set-cookie'][0];

    expect(res.status).toBe(200);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    expect((res.body as Body).data).not.toHaveProperty('token');
  });

  it('gives 401 without a valid token and 403 to a customer on admin', async () => {
    expect((await get('signed-in')).status).toBe(401);
    expect((await get('signed-in', 'access_token=forged')).status).toBe(401);

    const cookie = await cookieFor();
    expect((await get('signed-in', cookie)).status).toBe(200);
    expect((await get('admin', cookie)).status).toBe(403);
  });

  it('applies a role change and deactivation to an existing token', async () => {
    const cookie = await cookieFor();

    await prisma.user.update({ where: { email }, data: { role: 'ADMIN' } });
    expect((await get('admin', cookie)).status).toBe(200);

    await prisma.user.update({
      where: { email },
      data: { status: 'INACTIVE' },
    });
    expect((await get('signed-in', cookie)).status).toBe(401);
    expect((await login({ email, password })).status).toBe(401);
  });

  it('clears the cookie on logout, which needs a login', async () => {
    const url = '/api/v1/auth/logout';
    expect((await request(app.getHttpServer()).post(url)).status).toBe(401);

    await prisma.user.update({ where: { email }, data: { status: 'ACTIVE' } });
    const res = await request(app.getHttpServer())
      .post(url)
      .set('Cookie', await cookieFor());
    expect(res.status).toBe(200);
    expect(res.headers['set-cookie'][0]).toContain('Expires=Thu, 01 Jan 1970');
  });
});

describe('Rate limit (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createApp(true);
  });

  afterAll(async () => {
    await app.close();
  });

  it('blocks the sixth login attempt within a minute', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: `${run}-rate@example.com`, password });
      statuses.push(res.status);
    }
    expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
  });
});
