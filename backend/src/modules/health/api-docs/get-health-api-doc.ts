import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';

export function GetHealthApiDoc() {
  return applyDecorators(
    ApiOperation({ summary: 'Check that both databases are reachable' }),
    ApiResponse({
      status: 200,
      description: 'Both databases are up',
      schema: {
        example: {
          status: 'success',
          message: 'Service is healthy',
          data: { postgres: 'up', mongodb: 'up' },
        },
      },
    }),
    ApiResponse({
      status: 503,
      description: 'A database is down',
      schema: {
        example: {
          status: 'error',
          message: 'A database is unavailable',
          data: [{ field: 'mongodb', message: 'mongodb is down' }],
        },
      },
    }),
  );
}
