import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { requestLogger } from './common/middleware/request-logger.middleware';

/** Global settings shared by main.ts and the end-to-end tests. */
export function configureApp(app: INestApplication) {
  const config = app.get(ConfigService);

  app.use(requestLogger);
  app.setGlobalPrefix('api/v1');
  app.enableCors({ origin: config.getOrThrow<string>('FRONTEND_ORIGIN') });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();
}
