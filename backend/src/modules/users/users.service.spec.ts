import { ConflictException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../../database/postgres/prisma.service';
import { Prisma } from '../../generated/prisma/client';
import { UsersService } from './users.service';

const data = { name: 'A', email: 'a@example.com', passwordHash: 'hash' };

describe('UsersService', () => {
  const user = { create: jest.fn(), findUnique: jest.fn() };
  let service: UsersService;

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [UsersService, { provide: PrismaService, useValue: { user } }],
    }).compile();
    service = moduleRef.get(UsersService);
  });

  it('always creates a customer', async () => {
    await service.createCustomer(data);
    expect(user.create).toHaveBeenCalledWith({
      data: { ...data, role: 'CUSTOMER' },
    });
  });

  it('turns a duplicate email into a conflict', async () => {
    user.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('duplicate', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );
    await expect(service.createCustomer(data)).rejects.toThrow(
      ConflictException,
    );
  });

  it('passes other errors on', async () => {
    user.create.mockRejectedValue(new Error('connection lost'));
    await expect(service.createCustomer(data)).rejects.toThrow(
      'connection lost',
    );
  });
});
