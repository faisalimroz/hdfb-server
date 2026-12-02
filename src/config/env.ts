import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const booleanFromEnv = z
  .enum(['true', 'false'])
  .default('false')
  .transform((val) => val === 'true');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  APP_BASE_URL: z.string().url().default('http://localhost:5000'),
  FRONTEND_URL: z.string().url().default('http://localhost:3000'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),

  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),

  SEED_ADMIN_NAME: z.string().default('HDFB Super Admin'),
  SEED_ADMIN_EMAIL: z.string().email().default('admin@hdfb.org'),
  SEED_ADMIN_PASSWORD: z.string().min(8).default('ChangeMeStrongPassword!123'),

  UPLOAD_DIR: z.string().default('uploads'),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().positive().default(10),

  // SSLCommerz
  SSLCOMMERZ_STORE_ID: z.string().default(''),
  SSLCOMMERZ_STORE_PASSWD: z.string().default(''),
  SSLCOMMERZ_IS_LIVE: booleanFromEnv,

  // bKash Tokenized Checkout
  BKASH_APP_KEY: z.string().default(''),
  BKASH_APP_SECRET: z.string().default(''),
  BKASH_USERNAME: z.string().default(''),
  BKASH_PASSWORD: z.string().default(''),
  BKASH_BASE_URL: z.string().default('https://tokenized.sandbox.bka.sh/v1.2.0-beta'),

  // Nagad Checkout
  NAGAD_MERCHANT_ID: z.string().default(''),
  NAGAD_MERCHANT_NUMBER: z.string().default(''),
  NAGAD_PUBLIC_KEY: z.string().default(''),
  NAGAD_PRIVATE_KEY: z.string().default(''),
  NAGAD_BASE_URL: z
    .string()
    .default('http://sandbox.mynagad.com:10080/remote-payment-gateway-1.0/api/dfs'),

  // Bangla QR
  BANGLA_QR_MODE: z.enum(['direct', 'sslcommerz']).default('direct'),
  BANGLA_QR_MERCHANT_ID: z.string().default(''),
  BANGLA_QR_API_KEY: z.string().default(''),
  BANGLA_QR_WEBHOOK_SECRET: z.string().default(''),
  BANGLA_QR_BASE_URL: z.string().default(''),
});

export type EnvConfig = z.infer<typeof envSchema>;

let cachedEnv: EnvConfig | null = null;

export function loadEnv(): EnvConfig {
  if (cachedEnv) {
    return cachedEnv;
  }

  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Environment validation failed: ${formatted}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function resetEnvCache(): void {
  cachedEnv = null;
}

