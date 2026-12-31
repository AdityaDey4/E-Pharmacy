import { ApiProperty } from '@nestjs/swagger';
import type { AppResponseWrapperDTO } from '../../../utils/response';

export class HealthDTO {
  @ApiProperty({ enum: ['up', 'down'], example: 'up' })
  postgres!: 'up' | 'down';

  @ApiProperty({ enum: ['up', 'down'], example: 'up' })
  mongodb!: 'up' | 'down';
}

export type HealthResponseDTO = AppResponseWrapperDTO<HealthDTO>;
