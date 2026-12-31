import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/postgres/prisma.service';
import type { Address, Prisma } from '../../generated/prisma/client';
import { createErrorResponse } from '../../utils/response';
import type { CreateAddressDTO, UpdateAddressDTO } from './dto/request.dto';

export const MAX_ADDRESSES = 20;

@Injectable()
export class AddressesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, page: number, limit: number) {
    const where = { userId };
    const [items, totalCount] = await this.prisma.$transaction([
      this.prisma.address.findMany({
        where,
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.address.count({ where }),
    ]);
    return { items, totalCount };
  }

  create(userId: string, dto: CreateAddressDTO): Promise<Address> {
    return this.forUser(userId, async (tx) => {
      const count = await tx.address.count({ where: { userId } });
      if (count >= MAX_ADDRESSES) {
        throw new BadRequestException(
          createErrorResponse(`You can save up to ${MAX_ADDRESSES} addresses`),
        );
      }

      // The first address is always the default.
      const isDefault = count === 0 || dto.isDefault === true;
      if (isDefault) await this.clearDefault(tx, userId);

      return tx.address.create({ data: { ...dto, userId, isDefault } });
    });
  }

  update(userId: string, id: string, dto: UpdateAddressDTO): Promise<Address> {
    return this.forUser(userId, async (tx) => {
      await this.findOwned(tx, userId, id);
      return tx.address.update({ where: { id }, data: dto });
    });
  }

  remove(userId: string, id: string): Promise<void> {
    return this.forUser(userId, async (tx) => {
      const address = await this.findOwned(tx, userId, id);
      await tx.address.delete({ where: { id } });

      if (!address.isDefault) return;
      const next = await tx.address.findFirst({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      });
      if (next) {
        await tx.address.update({
          where: { id: next.id },
          data: { isDefault: true },
        });
      }
    });
  }

  setDefault(userId: string, id: string): Promise<Address> {
    return this.forUser(userId, async (tx) => {
      await this.findOwned(tx, userId, id);
      await this.clearDefault(tx, userId);
      return tx.address.update({ where: { id }, data: { isDefault: true } });
    });
  }

  /**
   * Runs changes to one user's addresses one at a time, so that two requests
   * cannot both pass the limit or both claim the default.
   */
  private forUser<T>(
    userId: string,
    work: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${userId}, 0))`;
      return work(tx);
    });
  }

  /** Someone else's address is reported as missing, not as forbidden. */
  private async findOwned(
    tx: Prisma.TransactionClient,
    userId: string,
    id: string,
  ): Promise<Address> {
    const address = await tx.address.findFirst({ where: { id, userId } });
    if (!address) {
      throw new NotFoundException(createErrorResponse('Address not found'));
    }
    return address;
  }

  private clearDefault(tx: Prisma.TransactionClient, userId: string) {
    return tx.address.updateMany({
      where: { userId, isDefault: true },
      data: { isDefault: false },
    });
  }
}
