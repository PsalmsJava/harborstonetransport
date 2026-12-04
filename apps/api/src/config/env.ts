import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  HOST: z.string().default('127.0.0.1'),
  TRUST_PROXY: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  COOKIE_SECURE: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  DATABASE_URL: z.string().min(10),
  SESSION_SECRET: z.string().min(32),
  CSRF_SECRET: z.string().min(32),
  APP_ORIGIN: z.string().default('http://localhost:5173'),
  ALLOWED_ORIGINS: z
    .string()
    .default('http://localhost:5173,http://127.0.0.1:5173,http://localhost:4000')
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  allowedOrigins: parsed.data.ALLOWED_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
};

if (
  env.NODE_ENV === 'production' &&
  (env.SESSION_SECRET.includes('change-me') || env.CSRF_SECRET.includes('change-me'))
) {
  throw new Error('Refusing to boot in production with placeholder SESSION_SECRET or CSRF_SECRET');
}
