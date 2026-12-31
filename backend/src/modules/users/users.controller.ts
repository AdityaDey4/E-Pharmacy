import { Body, Controller, Get, Patch, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AppLoggerService } from '../../common/logger/app-logger.service';
import type { RequestWithUser } from '../../common/types/request-with-user';
import { createSuccessResponse } from '../../utils/response';
import { GetProfileApiDoc } from './api-docs/get-profile-api-doc';
import { UpdateProfileApiDoc } from './api-docs/update-profile-api-doc';
import { UpdateProfileDTO } from './dto/request.dto';
import type { UserResponseDTO } from './dto/response.dto';
import { mapUserToDTO } from './mapper/users.mapper';
import { UsersService } from './users.service';

@ApiTags('Profile')
@Controller('users')
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly logger: AppLoggerService,
  ) {}

  @GetProfileApiDoc()
  @Get('me')
  async getProfile(@Req() req: RequestWithUser): Promise<UserResponseDTO> {
    // The id comes from the token, never from the request.
    const user = await this.users.getById(req.user.id);
    return createSuccessResponse('Profile fetched', mapUserToDTO(user));
  }

  @UpdateProfileApiDoc()
  @Patch('me')
  async updateProfile(
    @Req() req: RequestWithUser,
    @Body() dto: UpdateProfileDTO,
  ): Promise<UserResponseDTO> {
    const user = await this.users.updateProfile(req.user.id, dto);
    this.logger.log(
      `User ${user.id} updated the profile`,
      'UsersController@updateProfile',
    );
    return createSuccessResponse(
      'Profile updated successfully',
      mapUserToDTO(user),
    );
  }
}
