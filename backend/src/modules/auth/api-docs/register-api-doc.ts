import { applyDecorators } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { RegisterDTO } from '../dto/request.dto';

export function RegisterApiDoc() {
  return applyDecorators(
    ApiOperation({ summary: 'Create a customer account' }),
    ApiBody({ type: RegisterDTO }),
    ApiResponse({
      status: 201,
      description: 'Account created',
      schema: {
        example: {
          status: 'success',
          message: 'Account created successfully',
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
      status: 400,
      description: 'Validation failed',
      schema: {
        example: { status: 'error', message: 'Validation failed', data: [] },
      },
    }),
    ApiResponse({
      status: 409,
      description: 'Email is already registered',
      schema: {
        example: {
          status: 'error',
          message: 'Email is already registered',
          data: [],
        },
      },
    }),
    ApiResponse({
      status: 429,
      description: 'Too many requests',
      schema: {
        example: { status: 'error', message: 'Too many requests', data: [] },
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
