import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const logger = new Logger('HTTP');

export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const startedAt = Date.now();
  // The query string is left out so that sensitive values are not logged.
  const path = req.originalUrl.split('?')[0];

  res.on('finish', () => {
    logger.log(
      `${req.method} ${path} ${res.statusCode} ${Date.now() - startedAt}ms`,
    );
  });
  next();
}
