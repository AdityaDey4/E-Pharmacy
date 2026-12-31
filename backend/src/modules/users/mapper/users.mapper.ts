import type { User } from '../../../generated/prisma/client';
import type { UserDTO } from '../dto/response.dto';

/** Lists every field on purpose, so the password hash can never leak. */
export const mapUserToDTO = (user: User): UserDTO => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  status: user.status,
  createdAt: user.createdAt,
});
