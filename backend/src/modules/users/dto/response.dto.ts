import type { AppResponseWrapperDTO } from '../../../utils/response';
import { ApiProperty } from '@nestjs/swagger';
import { Role, UserStatus } from '../../../generated/prisma/enums';

export class UserDTO {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Asha Rao' })
  name!: string;

  @ApiProperty({ example: 'asha@example.com' })
  email!: string;

  @ApiProperty({ type: String, nullable: true, example: '+919800000000' })
  phone!: string | null;

  @ApiProperty({ enum: Object.values(Role) })
  role!: Role;

  @ApiProperty({ enum: Object.values(UserStatus) })
  status!: UserStatus;

  @ApiProperty()
  createdAt!: Date;
}

export type UserResponseDTO = AppResponseWrapperDTO<UserDTO>;
