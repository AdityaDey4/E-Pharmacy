import { Test } from '@nestjs/testing';
import { AppLoggerService } from '../../common/logger/app-logger.service';
import type { RequestWithUser } from '../../common/types/request-with-user';
import { AddressesController } from './addresses.controller';
import { AddressesService } from './addresses.service';

describe('AddressesController', () => {
  const addresses = { list: jest.fn(), remove: jest.fn() };
  const req = { user: { id: 'u1' } } as RequestWithUser;
  let controller: AddressesController;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AddressesController],
      providers: [
        { provide: AddressesService, useValue: addresses },
        { provide: AppLoggerService, useValue: { log: jest.fn() } },
      ],
    }).compile();
    controller = moduleRef.get(AddressesController);
  });

  it('pages the signed-in user addresses and hides internal fields', async () => {
    addresses.list.mockResolvedValue({
      items: [{ id: 'a1', userId: 'u1' }],
      totalCount: 26,
    });

    const res = await controller.list(req, { page: 2, limit: 25 });

    expect(addresses.list).toHaveBeenCalledWith('u1', 2, 25);
    expect(res.data.pageInfo.totalPages).toBe(2);
    expect(res.data.items[0]).not.toHaveProperty('userId');
  });

  it('deletes with the signed-in user id', async () => {
    await controller.remove(req, 'a1');
    expect(addresses.remove).toHaveBeenCalledWith('u1', 'a1');
  });
});
