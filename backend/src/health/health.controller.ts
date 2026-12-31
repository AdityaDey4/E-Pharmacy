import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { HealthService } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get()
  async check() {
    const checks = await this.health.check();

    if (Object.values(checks).includes('down')) {
      throw new ServiceUnavailableException({
        message: 'A database is unavailable',
        details: checks,
      });
    }
    return { status: 'ok', checks };
  }
}
