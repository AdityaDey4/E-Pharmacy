import { Controller, Get, HttpException, HttpStatus } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AppLoggerService } from '../../common/logger/app-logger.service';
import {
  createErrorResponse,
  createSuccessResponse,
} from '../../utils/response';
import { GetHealthApiDoc } from './api-docs/get-health-api-doc';
import type { HealthResponseDTO } from './dto/response.dto';
import { HealthService } from './health.service';

// Public route. Mark it @Public() once the access-token guard exists (step 1.5).
@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthService,
    private readonly logger: AppLoggerService,
  ) {}

  @GetHealthApiDoc()
  @Get()
  async check(): Promise<HealthResponseDTO> {
    const checks = await this.health.check();
    const down = Object.entries(checks).filter(
      ([, status]) => status === 'down',
    );

    if (down.length > 0) {
      this.logger.warn(
        `Down: ${down.map(([name]) => name).join(', ')}`,
        'HealthController@check',
      );
      throw new HttpException(
        createErrorResponse(
          'A database is unavailable',
          down.map(([name]) => ({ field: name, message: `${name} is down` })),
        ),
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
    return createSuccessResponse('Service is healthy', checks);
  }
}
