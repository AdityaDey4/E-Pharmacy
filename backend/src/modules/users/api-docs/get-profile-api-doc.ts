import { applyDecorators } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';

export function GetProfileApiDoc() {
  return applyDecorators(
    ApiCookieAuth(),
    ApiOperation({ summary: 'Get the signed-in user' }),
    ApiResponse({
      status: 200,
      description: 'Profile fetched',
      schema: {
        example: {
          status: 'success',
          message: 'Profile fetched',
          data: {
            id: '0b8f7a4e-2c1d-4f57-9a3e-6d2c1b0a9f11',
            name: 'Asha Rao',
            email: 'asha@example.com',
            phone: null,
            role: 'CUSTOMER',
            status: 'ACTIVE',
            createdAt: '2026-12-31T10:00:00.000Z',
          },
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
