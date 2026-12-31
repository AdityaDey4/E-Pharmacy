import { Test } from '@nestjs/testing';
import { AppLoggerService } from '../../common/logger/app-logger.service';
import type { RequestWithUser } from '../../common/types/request-with-user';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

const user = {
  id: 'u1',
  name: 'Asha',
  email: 'asha@example.com',
  passwordHash: 'secret-hash',
  phone: null,
  role: 'CUSTOMER',
  status: 'ACTIVE',
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('UsersController', () => {
  const users = { getById: jest.fn(), updateProfile: jest.fn() };
  const req = { user: { id: 'u1' } } as RequestWithUser;
  let controller: UsersController;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        { provide: UsersService, useValue: users },
        { provide: AppLoggerService, useValue: { log: jest.fn() } },
      ],
    }).compile();
    controller = moduleRef.get(UsersController);
  });

  it('reads and updates only the signed-in user, without the hash', async () => {
    users.getById.mockResolvedValue(user);
    users.updateProfile.mockResolvedValue(user);

    const read = await controller.getProfile(req);
    const updated = await controller.updateProfile(req, { name: 'Asha' });

    expect(users.getById).toHaveBeenCalledWith('u1');
    expect(users.updateProfile).toHaveBeenCalledWith('u1', { name: 'Asha' });
    expect(JSON.stringify([read, updated])).not.toContain('secret-hash');
  });
});
