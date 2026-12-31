import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import type { Request } from 'express';
import { Strategy } from 'passport-jwt';
import type { AuthUser } from '../../common/types/request-with-user';
import { UsersService } from '../users/users.service';
import { ACCESS_TOKEN_COOKIE } from './auth-cookie';

const fromCookie = (req: Request): string | null => {
  const cookies = req.cookies as Record<string, string> | undefined;
  return cookies?.[ACCESS_TOKEN_COOKIE] ?? null;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly users: UsersService,
  ) {
    super({
      jwtFromRequest: fromCookie,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
      algorithms: ['HS256'],
      ignoreExpiration: false,
    });
  }

  /** Reads the user again, so deactivation and role changes apply at once. */
  async validate(payload: { sub: string }): Promise<AuthUser | false> {
    const user = await this.users.findById(payload.sub);
    if (!user || user.status !== 'ACTIVE') return false;
    return { id: user.id, email: user.email, role: user.role };
  }
}
