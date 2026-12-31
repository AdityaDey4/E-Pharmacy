import { getConnectionToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../../database/postgres/prisma.service';
import { HealthService } from './health.service';

describe('HealthService', () => {
  const prisma = { $queryRaw: jest.fn() };
  const ping = jest.fn();
  let service: HealthService;

  beforeEach(async () => {
    prisma.$queryRaw.mockResolvedValue([]);
    ping.mockResolvedValue({ ok: 1 });
    const moduleRef = await Test.createTestingModule({
      providers: [
        HealthService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: getConnectionToken(),
          useValue: { db: { admin: () => ({ ping }) } },
        },
      ],
    }).compile();
    service = moduleRef.get(HealthService);
  });

  it('reports both as up', async () => {
    await expect(service.check()).resolves.toEqual({
      postgres: 'up',
      mongodb: 'up',
    });
  });

  it('reports a failing database as down', async () => {
    ping.mockRejectedValue(new Error('connection refused'));

    await expect(service.check()).resolves.toEqual({
      postgres: 'up',
      mongodb: 'down',
    });
  });
});
