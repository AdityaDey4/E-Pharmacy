import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';
import { AppLoggerService } from '../logger/app-logger.service';
import { createErrorResponse } from '../../utils/response';

/** Safety net that keeps every error in the response envelope. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly logger: AppLoggerService) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    if (!(exception instanceof HttpException)) {
      // Unexpected errors are logged in full but never sent to the client.
      this.logger.errorFrom(
        exception,
        'AllExceptionsFilter@catch',
        'Unhandled error',
      );
      response
        .status(HttpStatus.INTERNAL_SERVER_ERROR)
        .json(createErrorResponse('Internal server error'));
      return;
    }

    const body = exception.getResponse();
    const isEnvelope =
      typeof body === 'object' &&
      (body as { status?: string }).status === 'error';

    response
      .status(exception.getStatus())
      .json(isEnvelope ? body : createErrorResponse(exception.message));
  }
}
