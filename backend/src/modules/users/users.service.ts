import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/postgres/prisma.service';
import { Prisma, User } from '../../generated/prisma/client';
import { createErrorResponse } from '../../utils/response';

export interface NewCustomer {
  name: string;
  email: string;
  passwordHash: string;
  phone?: string;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async getById(id: string): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException(createErrorResponse('User not found'));
    }
    return user;
  }

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  updateProfile(
    id: string,
    data: { name?: string; phone?: string | null },
  ): Promise<User> {
    // Named fields only, so role, status or email can never be changed here.
    return this.prisma.user.update({
      where: { id },
      data: { name: data.name, phone: data.phone },
    });
  }

  async createCustomer(data: NewCustomer): Promise<User> {
    try {
      // The role is set here so that no caller can choose it.
      return await this.prisma.user.create({
        data: { ...data, role: 'CUSTOMER' },
      });
    } catch (error) {
      // The unique index is what makes this safe under concurrent requests.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          createErrorResponse('Email is already registered', [
            { field: 'email', message: 'Email is already registered' },
          ]),
        );
      }
      throw error;
    }
  }
}
