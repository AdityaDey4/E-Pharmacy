import { validateEnv } from './env.validation';

const valid = {
  FRONTEND_ORIGIN: 'http://localhost:5173',
  DATABASE_URL: 'postgresql://u:p@localhost:5440/db',
  MONGODB_URI: 'mongodb://localhost:27027/db',
  STORAGE_DRIVER: 'PUBLIC',
};

describe('validateEnv', () => {
  it('accepts a complete PUBLIC configuration', () => {
    expect(validateEnv(valid).PORT).toBe(3000);
  });

  it('rejects a trailing comma in STORAGE_DRIVER', () => {
    expect(() => validateEnv({ ...valid, STORAGE_DRIVER: 'PUBLIC,' })).toThrow(
      'STORAGE_DRIVER',
    );
  });

  it('names a missing variable', () => {
    expect(() => validateEnv({ ...valid, DATABASE_URL: undefined })).toThrow(
      'DATABASE_URL',
    );
  });

  it('requires S3 settings when the driver is S3', () => {
    expect(() => validateEnv({ ...valid, STORAGE_DRIVER: 'S3' })).toThrow(
      'S3_BUCKET',
    );
  });
});
