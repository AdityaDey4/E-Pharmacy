import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../../database/postgres/prisma.service';
import { AddressesService, MAX_ADDRESSES } from './addresses.service';
import type { CreateAddressDTO } from './dto/request.dto';

const dto = { recipientName: 'Asha', city: 'Kolkata' } as CreateAddressDTO;

describe('AddressesService', () => {
  const tx = {
    $executeRaw: jest.fn(),
    address: {
      count: jest.fn(),
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
    },
  };
  const prisma = {
    $transaction: (work: (client: typeof tx) => unknown) => work(tx),
  };
  let service: AddressesService;

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AddressesService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = moduleRef.get(AddressesService);
  });

  it('makes the first address the default', async () => {
    tx.address.count.mockResolvedValue(0);
    await service.create('u1', dto);
    expect(tx.address.create).toHaveBeenCalledWith({
      data: { ...dto, userId: 'u1', isDefault: true },
    });
  });

  it('keeps the current default unless asked', async () => {
    tx.address.count.mockResolvedValue(1);
    await service.create('u1', dto);
    expect(tx.address.updateMany).not.toHaveBeenCalled();
  });

  it('refuses more than the limit', async () => {
    tx.address.count.mockResolvedValue(MAX_ADDRESSES);
    await expect(service.create('u1', dto)).rejects.toThrow(
      BadRequestException,
    );
    expect(tx.address.create).not.toHaveBeenCalled();
  });

  it.each([
    ['update', () => service.update('u2', 'a1', {})],
    ['remove', () => service.remove('u2', 'a1')],
    ['setDefault', () => service.setDefault('u2', 'a1')],
  ])('%s refuses an address the user does not own', async (_, act) => {
    tx.address.findFirst.mockResolvedValue(null);

    await expect(act()).rejects.toThrow(NotFoundException);

    expect(tx.address.findFirst).toHaveBeenCalledWith({
      where: { id: 'a1', userId: 'u2' },
    });
    expect(tx.address.update).not.toHaveBeenCalled();
    expect(tx.address.delete).not.toHaveBeenCalled();
    expect(tx.address.updateMany).not.toHaveBeenCalled();
  });

  it('promotes another address when the default is deleted', async () => {
    tx.address.findFirst
      .mockResolvedValueOnce({ id: 'a1', isDefault: true })
      .mockResolvedValueOnce({ id: 'a2' });
    await service.remove('u1', 'a1');
    expect(tx.address.update).toHaveBeenCalledWith({
      where: { id: 'a2' },
      data: { isDefault: true },
    });
  });
});
