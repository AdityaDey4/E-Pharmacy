import { Injectable, LoggerService } from '@nestjs/common';
import { createLogger, format, transports } from 'winston';

@Injectable()
export class AppLoggerService implements LoggerService {
  private readonly winston = createLogger({
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    format: format.combine(
      format.timestamp(),
      format.printf(({ timestamp, level, message, context, ...meta }) => {
        const extra = Object.keys(meta).length
          ? ` ${JSON.stringify(meta)}`
          : '';
        const where = typeof context === 'string' ? ` [${context}]` : '';
        return `${String(timestamp)} ${level.toUpperCase()}${where} ${String(message)}${extra}`;
      }),
    ),
    transports: [new transports.Console()],
  });

  log(message: string, context?: string) {
    this.winston.info(message, { context });
  }

  debug(message: string, context?: string) {
    this.winston.debug(message, { context });
  }

  warn(message: string, context?: string) {
    this.winston.warn(message, { context });
  }

  /** Nest calls this with (message, stack, context). */
  error(message: string, stack?: string, context?: string) {
    this.winston.error(message, { context, stack });
  }

  /** `meta` must not contain passwords, tokens, keys or signed URLs. */
  errorFrom(
    error: unknown,
    context: string,
    message: string,
    meta: Record<string, unknown> = {},
  ) {
    this.winston.error(message, {
      ...meta,
      context,
      stack: error instanceof Error ? error.stack : String(error),
    });
  }
}
