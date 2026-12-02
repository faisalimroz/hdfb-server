import crypto from 'crypto';
import axios from 'axios';
import { getPaymentGatewayConfigs } from '../../config/payment';
import { AppError } from '../../utils/AppError';
import { initiateSslCommerzPayment } from './sslcommerzService';

export interface BanglaQrInitInput {
  transactionId: string;
  amount: number;
  donorName: string;
  mobile: string;
  categoryName: string;
}

export interface BanglaQrInitResult {
  mode: 'direct' | 'sslcommerz';
  checkoutUrl?: string;
  qrPayload?: string;
  gatewayRefId?: string;
  raw: Record<string, unknown>;
}

export interface BanglaQrVerifyResult {
  isCompleted: boolean;
  transactionId: string;
  gatewayTransactionId: string;
  amount: number;
  status: string;
  raw: Record<string, unknown>;
}

function assertBanglaQrDirectConfigured(): void {
  const { banglaQr } = getPaymentGatewayConfigs();
  if (!banglaQr.merchantId || !banglaQr.apiKey || !banglaQr.baseUrl) {
    throw new AppError(
      'Bangla QR credentials (BANGLA_QR_MERCHANT_ID, BANGLA_QR_API_KEY, BANGLA_QR_BASE_URL) are not configured',
      503
    );
  }
}

export async function initiateBanglaQrPayment(
  input: BanglaQrInitInput
): Promise<BanglaQrInitResult> {
  const { appBaseUrl, banglaQr } = getPaymentGatewayConfigs();

  if (banglaQr.mode === 'sslcommerz') {
    const sslResult = await initiateSslCommerzPayment({
      ...input,
      multiCardName: 'banglaqr',
      callbackPrefix: '/api/donations/callbacks/sslcommerz',
    });
    return {
      mode: 'sslcommerz',
      checkoutUrl: sslResult.gatewayPageUrl,
      gatewayRefId: sslResult.sessionKey,
      raw: sslResult.raw,
    };
  }

  assertBanglaQrDirectConfigured();

  const response = await axios.post<Record<string, unknown>>(
    `${banglaQr.baseUrl}/payments/init`,
    {
      merchantId: banglaQr.merchantId,
      transactionId: input.transactionId,
      amount: Number(input.amount.toFixed(2)),
      currency: 'BDT',
      purpose: `HDFB Donation - ${input.categoryName}`,
      customerName: input.donorName,
      customerMobile: input.mobile,
      callbackUrl: `${appBaseUrl}/api/donations/callbacks/bangla-qr/ipn`,
    },
    {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Merchant-Id': banglaQr.merchantId,
        Authorization: `Bearer ${banglaQr.apiKey}`,
      },
      timeout: 15000,
    }
  );

  const data = response.data;
  const qrPayload =
    typeof data.qrPayload === 'string'
      ? data.qrPayload
      : typeof data.qrString === 'string'
        ? data.qrString
        : undefined;
  const checkoutUrl =
    typeof data.checkoutUrl === 'string'
      ? data.checkoutUrl
      : typeof data.paymentUrl === 'string'
        ? data.paymentUrl
        : undefined;

  if (!qrPayload && !checkoutUrl) {
    throw new AppError('Bangla QR initialization returned neither QR payload nor checkout URL', 502);
  }

  return {
    mode: 'direct',
    qrPayload,
    checkoutUrl,
    gatewayRefId: String(data.gatewayTransactionId ?? data.referenceId ?? ''),
    raw: data,
  };
}

export function verifyBanglaQrWebhookSignature(
  rawBodyString: string,
  signatureHeader: string | undefined
): boolean {
  const { banglaQr } = getPaymentGatewayConfigs();
  if (!banglaQr.webhookSecret) {
    return true;
  }
  if (!signatureHeader) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', banglaQr.webhookSecret)
    .update(rawBodyString)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(signatureHeader.trim(), 'utf8');
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export async function verifyBanglaQrPayment(
  transactionId: string
): Promise<BanglaQrVerifyResult> {
  assertBanglaQrDirectConfigured();
  const { banglaQr } = getPaymentGatewayConfigs();

  const response = await axios.get<Record<string, unknown>>(
    `${banglaQr.baseUrl}/payments/${encodeURIComponent(transactionId)}`,
    {
      headers: {
        Accept: 'application/json',
        'X-Merchant-Id': banglaQr.merchantId,
        Authorization: `Bearer ${banglaQr.apiKey}`,
      },
      timeout: 15000,
    }
  );

  const data = response.data;
  const status = String(data.status ?? '').toUpperCase();

  return {
    isCompleted: status === 'COMPLETED' || status === 'PAID' || status === 'SUCCESS',
    transactionId: String(data.transactionId ?? transactionId),
    gatewayTransactionId: String(data.gatewayTransactionId ?? data.rrn ?? ''),
    amount: Number(data.amount ?? 0),
    status,
    raw: data,
  };
}
