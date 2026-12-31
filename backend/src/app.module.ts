import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { envSchema } from './config/env.schema';
import { MongodbModule } from './database/mongodb/mongodb.module';
import { PostgresModule } from './database/postgres/postgres.module';
import { AddressesModule } from './modules/addresses/addresses.module';
import { AuthModule } from './modules/auth/auth.module';
import { HealthModule } from './modules/health/health.module';
import { LoggerModule } from './common/logger/logger.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envSchema,
      validationOptions: { allowUnknown: true, abortEarly: false },
    }),
    LoggerModule,
    PostgresModule,
    MongodbModule,
    AuthModule,
    AddressesModule,
    HealthModule,
  ],
})
export class AppModule {}
