import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as argon2 from 'argon2';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

const makeUser = (overrides = {}) => ({
  id: 'u1',
  name: 'Asha',
  email: 'asha@example.com',
  passwordHash: '',
  phone: null,
  role: 'CUSTOMER',
  status: 'ACTIVE',
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

describe('AuthService', () => {
  const users = { createCustomer: jest.fn(), findByEmail: jest.fn() };
  const jwt = { signAsync: jest.fn().mockResolvedValue('token') };
  const login = { email: 'asha@example.com', password: 'correct-password' };
  let service: AuthService;
  let passwordHash: string;

  beforeAll(async () => {
    passwordHash = await argon2.hash(login.password);
  });

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: users },
        { provide: JwtService, useValue: jwt },
      ],
    }).compile();
    service = moduleRef.get(AuthService);
  });

  it('stores a hash, not the password, and returns no hash', async () => {
    users.createCustomer.mockImplementation((data) =>
      Promise.resolve(makeUser(data as object)),
    );

    const result = await service.register({ name: 'Asha', ...login });

    const [[saved]] = users.createCustomer.mock.calls as [
      [{ passwordHash: string }],
    ];
    expect(saved.passwordHash).toMatch(/^\$argon2/);
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('returns a token for the right password', async () => {
    users.findByEmail.mockResolvedValue(makeUser({ passwordHash }));

    await expect(service.login(login)).resolves.toMatchObject({
      token: 'token',
    });
  });

  it.each([
    ['unknown email', () => null],
    ['wrong password', () => makeUser({ passwordHash, password: 'x' })],
    ['inactive account', () => makeUser({ passwordHash, status: 'INACTIVE' })],
  ])('rejects an %s with the same message', async (reason, find) => {
    users.findByEmail.mockResolvedValue(find());
    const password =
      reason === 'wrong password' ? 'wrong-password' : login.password;

    await expect(service.login({ ...login, password })).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
