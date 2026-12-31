import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
  Matches,
  Max,
  Min,
  ValidateIf,
  validateSync,
} from 'class-validator';

export enum StorageDriver {
  PUBLIC = 'PUBLIC',
  S3 = 'S3',
}

const usesS3 = (env: EnvironmentVariables) =>
  env.STORAGE_DRIVER === StorageDriver.S3;

export class EnvironmentVariables {
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  @IsString()
  @IsNotEmpty()
  FRONTEND_ORIGIN!: string;

  @Matches(/^postgres(ql)?:\/\//, {
    message: 'DATABASE_URL must start with postgresql://',
  })
  DATABASE_URL!: string;

  @Matches(/^mongodb(\+srv)?:\/\//, {
    message: 'MONGODB_URI must start with mongodb://',
  })
  MONGODB_URI!: string;

  @IsIn(Object.values(StorageDriver), {
    message: 'STORAGE_DRIVER must be exactly PUBLIC or S3',
  })
  STORAGE_DRIVER!: StorageDriver;

  @ValidateIf(usesS3)
  @IsNotEmpty()
  S3_BUCKET?: string;

  @ValidateIf(usesS3)
  @IsNotEmpty()
  S3_REGION?: string;

  @ValidateIf(usesS3)
  @IsNotEmpty()
  S3_ACCESS_KEY_ID?: string;

  @ValidateIf(usesS3)
  @IsNotEmpty()
  S3_SECRET_ACCESS_KEY?: string;
}

export function validateEnv(config: Record<string, unknown>) {
  const env = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(env);

  if (errors.length > 0) {
    // Only names and rules are printed, never values, which may be secrets.
    const messages = errors.flatMap((e) => Object.values(e.constraints ?? {}));
    throw new Error(`Invalid environment:\n- ${messages.join('\n- ')}`);
  }
  return env;
}
