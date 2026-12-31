import { applyDecorators } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
} from '@nestjs/swagger';

export function SetDefaultAddressApiDoc() {
  return applyDecorators(
    ApiCookieAuth(),
    ApiOperation({ summary: 'Make an address the default' }),
    ApiParam({ name: 'id', format: 'uuid' }),
    ApiResponse({
      status: 200,
      description: 'Default address updated',
      schema: {
        example: {
          status: 'success',
          message: 'Default address updated',
          data: {
            id: '3f1c2b9a-7d4e-4a10-8b6c-5e2f9a1d0c44',
            recipientName: 'Asha Rao',
            phone: '+919800000000',
            line1: '12 Park Street',
            line2: null,
            city: 'Kolkata',
            state: 'West Bengal',
            postalCode: '700001',
            isDefault: true,
          },
        },
      },
    }),
    ApiResponse({
      status: 400,
      description: 'Validation failed',
      schema: {
        example: { status: 'error', message: 'Validation failed', data: [] },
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
      status: 403,
      description: 'You do not have access to this resource',
      schema: {
        example: {
          status: 'error',
          message: 'You do not have access to this resource',
          data: [],
        },
      },
    }),
    ApiResponse({
      status: 404,
      description: 'Address not found',
      schema: {
        example: { status: 'error', message: 'Address not found', data: [] },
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
