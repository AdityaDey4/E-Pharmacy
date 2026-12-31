import { envSchema } from './env.schema';

const valid = {
  FRONTEND_ORIGIN: 'http://localhost:5173',
  DATABASE_URL: 'postgresql://u:p@localhost:5440/db',
  MONGODB_URI: 'mongodb://localhost:27027/db',
  STORAGE_DRIVER: 'PUBLIC',
  JWT_SECRET: 'x'.repeat(32),
};

const errorFor = (env: Record<string, unknown>) =>
  envSchema.validate(env, { allowUnknown: true, abortEarly: false }).error
    ?.message;

describe('envSchema', () => {
  it('accepts a complete PUBLIC configuration', () => {
    expect(errorFor(valid)).toBeUndefined();
  });

  it('accepts empty S3 settings when the driver is PUBLIC', () => {
    expect(errorFor({ ...valid, S3_BUCKET: '' })).toBeUndefined();
  });

  it('rejects a trailing comma in STORAGE_DRIVER', () => {
    expect(errorFor({ ...valid, STORAGE_DRIVER: 'PUBLIC,' })).toContain(
      'STORAGE_DRIVER',
    );
  });

  it('names a missing variable', () => {
    expect(errorFor({ ...valid, DATABASE_URL: undefined })).toContain(
      'DATABASE_URL',
    );
  });

  it('requires S3 settings when the driver is S3', () => {
    expect(errorFor({ ...valid, STORAGE_DRIVER: 'S3' })).toContain('S3_BUCKET');
  });

  it('rejects a weak or missing JWT secret', () => {
    expect(errorFor({ ...valid, JWT_SECRET: 'short' })).toContain('JWT_SECRET');
    expect(errorFor({ ...valid, JWT_SECRET: undefined })).toContain(
      'JWT_SECRET',
    );
  });
});
