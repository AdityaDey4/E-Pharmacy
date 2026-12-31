import { applyDecorators } from '@nestjs/common';
import {
  ApiBody,
  ApiCookieAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
} from '@nestjs/swagger';
import { UpdateAddressDTO } from '../dto/request.dto';

export function UpdateAddressApiDoc() {
  return applyDecorators(
    ApiCookieAuth(),
    ApiOperation({ summary: 'Update an address' }),
    ApiParam({ name: 'id', format: 'uuid' }),
    ApiBody({ type: UpdateAddressDTO }),
    ApiResponse({
      status: 200,
      description: 'Address updated successfully',
      schema: {
        example: {
          status: 'success',
          message: 'Address updated successfully',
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
