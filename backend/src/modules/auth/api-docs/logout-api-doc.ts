import { applyDecorators } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';

export function LogoutApiDoc() {
  return applyDecorators(
    ApiOperation({ summary: 'Clear the access token cookie' }),
    ApiCookieAuth(),
    ApiResponse({
      status: 200,
      description: 'Logged out',
      schema: {
        example: {
          status: 'success',
          message: 'Logged out successfully',
          data: null,
        },
      },
    }),
    ApiResponse({
      status: 401,
      description: 'Please log in',
      schema: {
        example: { status: 'error', message: 'Please log in', data: [] },
      },
    }),
    ApiResponse({
      status: 500,
      description: 'Internal server error',
      schema: {
        example: {
          status: 'error',
          message: 'Internal server error',
          data: [],
        },
      },
    }),
  );
}
