import type { Request } from 'express';
import type { Role } from '../../generated/prisma/enums';

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
}

export interface RequestWithUser extends Request {
  user: AuthUser;
}
