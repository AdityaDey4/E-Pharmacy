import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Response } from 'express';
import { AppLoggerService } from '../../common/logger/app-logger.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  const auth = { register: jest.fn(), login: jest.fn() };
  const res = { cookie: jest.fn(), clearCookie: jest.fn() };
  let controller: AuthController;

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: auth },
        { provide: AppLoggerService, useValue: { log: jest.fn() } },
        {
          provide: ConfigService,
          useValue: { get: () => 'production', getOrThrow: () => 3600 },
        },
      ],
    })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = moduleRef.get(AuthController);
  });

  it('puts the token in a protected cookie and not in the body', async () => {
    auth.login.mockResolvedValue({ user: { id: 'u1' }, token: 'secret-token' });

    const body = await controller.login(
      { email: 'a@example.com', password: 'p' },
      res as unknown as Response,
    );

    expect(res.cookie).toHaveBeenCalledWith('access_token', 'secret-token', {
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
      path: '/',
      maxAge: 3_600_000,
    });
    expect(JSON.stringify(body)).not.toContain('secret-token');
  });

  it('clears the cookie on logout', () => {
    controller.logout(res as unknown as Response);
    expect(res.clearCookie).toHaveBeenCalledWith(
      'access_token',
      expect.objectContaining({ path: '/' }),
    );
  });
});
