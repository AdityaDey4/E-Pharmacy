import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { createErrorResponse } from '../../utils/response';
import type { UserDTO } from '../users/dto/response.dto';
import { mapUserToDTO } from '../users/mapper/users.mapper';
import { UsersService } from '../users/users.service';
import type { LoginDTO, RegisterDTO } from './dto/request.dto';

@Injectable()
export class AuthService {
  private dummyHash?: Promise<string>;

  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDTO): Promise<UserDTO> {
    const user = await this.users.createCustomer({
      name: dto.name,
      email: dto.email,
      phone: dto.phone,
      passwordHash: await argon2.hash(dto.password),
    });
    return mapUserToDTO(user);
  }

  async login(dto: LoginDTO): Promise<{ user: UserDTO; token: string }> {
    const user = await this.users.findByEmail(dto.email);

    // An unknown email still costs one verification, so timing reveals little.
    this.dummyHash ??= argon2.hash('no-such-user');
    const matches = await argon2.verify(
      user?.passwordHash ?? (await this.dummyHash),
      dto.password,
    );

    // One message for every failure, so accounts cannot be discovered.
    if (!user || !matches || user.status !== 'ACTIVE') {
      throw new UnauthorizedException(
        createErrorResponse('Invalid email or password'),
      );
    }

    const token = await this.jwt.signAsync({ sub: user.id });
    return { user: mapUserToDTO(user), token };
  }
}
