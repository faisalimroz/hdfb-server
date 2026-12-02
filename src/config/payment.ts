import { loadEnv } from './env';

export interface SslCommerzConfig {
  storeId: string;
  storePassword: string;
  isLive: boolean;
  initUrl: string;
  validationUrl: string;
}

export interface BkashConfig {
  appKey: string;
  appSecret: string;
  username: string;
  password: string;
  baseUrl: string;
}

export interface NagadConfig {
  merchantId: string;
  merchantNumber: string;
  publicKey: string;
  privateKey: string;
  baseUrl: string;
}

export interface BanglaQrConfig {
  mode: 'direct' | 'sslcommerz';
  merchantId: string;
  apiKey: string;
  webhookSecret: string;
  baseUrl: string;
}

export interface PaymentGatewayConfigs {
  appBaseUrl: string;
  frontendUrl: string;
  sslcommerz: SslCommerzConfig;
  bkash: BkashConfig;
  nagad: NagadConfig;
  banglaQr: BanglaQrConfig;
}

function normalizePem(rawKey: string, type: 'PUBLIC KEY' | 'RSA PRIVATE KEY' | 'PRIVATE KEY'): string {
  const trimmed = rawKey.trim();
  if (!trimmed) return '';
  const withNewlines = trimmed.replace(/\\n/g, '\n');
  if (withNewlines.includes('-----BEGIN')) {
    return withNewlines;
  }
  const wrapped = withNewlines.replace(/\s+/g, '').match(/.{1,64}/g)?.join('\n') ?? withNewlines;
  return `-----BEGIN ${type}-----\n${wrapped}\n-----END ${type}-----`;
}

export function getPaymentGatewayConfigs(): PaymentGatewayConfigs {
  const env = loadEnv();
  const sslBase = env.SSLCOMMERZ_IS_LIVE
    ? 'https://securepay.sslcommerz.com'
    : 'https://sandbox.sslcommerz.com';

  return {
    appBaseUrl: env.APP_BASE_URL.replace(/\/+$/, ''),
    frontendUrl: env.FRONTEND_URL.replace(/\/+$/, ''),
    sslcommerz: {
      storeId: env.SSLCOMMERZ_STORE_ID,
      storePassword: env.SSLCOMMERZ_STORE_PASSWD,
      isLive: env.SSLCOMMERZ_IS_LIVE,
      initUrl: `${sslBase}/gwprocess/v4/api.php`,
      validationUrl: `${sslBase}/validator/api/validationserverAPI.php`,
    },
    bkash: {
      appKey: env.BKASH_APP_KEY,
      appSecret: env.BKASH_APP_SECRET,
      username: env.BKASH_USERNAME,
      password: env.BKASH_PASSWORD,
      baseUrl: env.BKASH_BASE_URL.replace(/\/+$/, ''),
    },
    nagad: {
      merchantId: env.NAGAD_MERCHANT_ID,
      merchantNumber: env.NAGAD_MERCHANT_NUMBER,
      publicKey: normalizePem(env.NAGAD_PUBLIC_KEY, 'PUBLIC KEY'),
      privateKey: normalizePem(env.NAGAD_PRIVATE_KEY, 'RSA PRIVATE KEY'),
      baseUrl: env.NAGAD_BASE_URL.replace(/\/+$/, ''),
    },
    banglaQr: {
      mode: env.BANGLA_QR_MODE,
      merchantId: env.BANGLA_QR_MERCHANT_ID,
      apiKey: env.BANGLA_QR_API_KEY,
      webhookSecret: env.BANGLA_QR_WEBHOOK_SECRET,
      baseUrl: env.BANGLA_QR_BASE_URL.replace(/\/+$/, ''),
    },
  };
}

