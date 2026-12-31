import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from './config/env.validation';
import { MongodbModule } from './database/mongodb/mongodb.module';
import { PostgresModule } from './database/postgres/postgres.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    PostgresModule,
    MongodbModule,
    HealthModule,
  ],
})
export class AppModule {}
