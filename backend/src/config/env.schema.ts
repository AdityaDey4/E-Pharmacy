import Joi from 'joi';

// Messages name the variable but never print its value, which may be a secret.
const requiredForS3 = Joi.string().when('STORAGE_DRIVER', {
  is: 'S3',
  then: Joi.required(),
  otherwise: Joi.string().allow(''),
});

export const envSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'test', 'production')
    .default('development'),
  PORT: Joi.number().port().default(3000),
  // Comma-separated list of origins that may call the API with cookies.
  FRONTEND_ORIGIN: Joi.string().required(),
  DATABASE_URL: Joi.string()
    .pattern(/^postgres(ql)?:\/\//)
    .required()
    .messages({
      'string.pattern.base': 'DATABASE_URL must start with postgresql://',
    }),
  MONGODB_URI: Joi.string()
    .pattern(/^mongodb(\+srv)?:\/\//)
    .required()
    .messages({
      'string.pattern.base': 'MONGODB_URI must start with mongodb://',
    }),
  JWT_SECRET: Joi.string().min(32).required(),
  JWT_EXPIRES_IN_SECONDS: Joi.number()
    .integer()
    .min(60)
    .max(86400)
    .default(3600),
  STORAGE_DRIVER: Joi.string().valid('PUBLIC', 'S3').required(),
  S3_BUCKET: requiredForS3,
  S3_REGION: requiredForS3,
  S3_ACCESS_KEY_ID: requiredForS3,
  S3_SECRET_ACCESS_KEY: requiredForS3,
});
