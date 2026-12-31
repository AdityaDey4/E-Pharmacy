import { BadRequestException, ValidationError } from '@nestjs/common';
import { createErrorResponse, ErrorDetail } from './response';

function toDetails(errors: ValidationError[], parent = ''): ErrorDetail[] {
  return errors.flatMap((error) => {
    const field = parent ? `${parent}.${error.property}` : error.property;
    const own = Object.values(error.constraints ?? {}).map((message) => ({
      field,
      message,
    }));
    return [...own, ...toDetails(error.children ?? [], field)];
  });
}

export function validationExceptionFactory(errors: ValidationError[]) {
  return new BadRequestException(
    createErrorResponse('Validation failed', toDetails(errors)),
  );
}
