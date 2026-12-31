import {
  Body,
  Controller,
  HttpCode,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Response } from 'express';
import { AppLoggerService } from '../../common/logger/app-logger.service';
import { Public } from '../../common/decorators/public.decorator';
import { createSuccessResponse } from '../../utils/response';
import { LoginApiDoc } from './api-docs/login-api-doc';
import { LogoutApiDoc } from './api-docs/logout-api-doc';
import { RegisterApiDoc } from './api-docs/register-api-doc';
import { ACCESS_TOKEN_COOKIE, accessCookieOptions } from './auth-cookie';
import { AuthService } from './auth.service';
import { LoginDTO, RegisterDTO } from './dto/request.dto';
import type {
  AuthUserResponseDTO,
  LogoutResponseDTO,
} from './dto/response.dto';

// Errors are not caught here: HttpExceptions already carry the envelope, and the
// global filter logs anything unexpected and answers with a generic 500.
@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
    private readonly logger: AppLoggerService,
  ) {}

  @Public()
  @UseGuards(ThrottlerGuard)
  @RegisterApiDoc()
  @Post('register')
  async register(@Body() dto: RegisterDTO): Promise<AuthUserResponseDTO> {
    const user = await this.auth.register(dto);
    this.logger.log(`User ${user.id} registered`, 'AuthController@register');
    return createSuccessResponse('Account created successfully', user);
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @LoginApiDoc()
  @HttpCode(200)
  @Post('login')
  async login(
    @Body() dto: LoginDTO,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthUserResponseDTO> {
    const { user, token } = await this.auth.login(dto);
    const seconds = this.config.getOrThrow<number>('JWT_EXPIRES_IN_SECONDS');

    res.cookie(ACCESS_TOKEN_COOKIE, token, {
      ...this.cookieOptions(),
      maxAge: seconds * 1000,
    });
    this.logger.log(`User ${user.id} logged in`, 'AuthController@login');
    return createSuccessResponse('Logged in successfully', user);
  }

  @LogoutApiDoc()
  @HttpCode(200)
  @Post('logout')
  logout(@Res({ passthrough: true }) res: Response): LogoutResponseDTO {
    res.clearCookie(ACCESS_TOKEN_COOKIE, this.cookieOptions());
    return createSuccessResponse('Logged out successfully', null);
  }

  private cookieOptions() {
    return accessCookieOptions(
      this.config.get<string>('NODE_ENV') === 'production',
    );
  }
}
