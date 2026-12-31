import { HttpException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppLoggerService } from '../../common/logger/app-logger.service';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

describe('HealthController', () => {
  const health = { check: jest.fn() };
  let controller: HealthController;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        { provide: HealthService, useValue: health },
        { provide: AppLoggerService, useValue: { warn: jest.fn() } },
      ],
    }).compile();
    controller = moduleRef.get(HealthController);
  });

  it('returns a success envelope when both are up', async () => {
    health.check.mockResolvedValue({ postgres: 'up', mongodb: 'up' });

    await expect(controller.check()).resolves.toEqual({
      status: 'success',
      message: 'Service is healthy',
      data: { postgres: 'up', mongodb: 'up' },
    });
  });

  it('throws 503 naming the database that is down', async () => {
    health.check.mockResolvedValue({ postgres: 'up', mongodb: 'down' });

    const error = (await controller
      .check()
      .catch((e: unknown) => e)) as HttpException;

    expect(error.getStatus()).toBe(503);
    expect(error.getResponse()).toMatchObject({
      status: 'error',
      data: [{ field: 'mongodb', message: 'mongodb is down' }],
    });
  });
});
