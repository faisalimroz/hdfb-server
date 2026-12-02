import axios from 'axios';
import { getPaymentGatewayConfigs } from '../../config/payment';
import { AppError } from '../../utils/AppError';

export interface SslCommerzInitInput {
  transactionId: string;
  amount: number;
  donorName: string;
  mobile: string;
  categoryName: string;
  multiCardName?: string;
  callbackPrefix?: string;
}

export interface SslCommerzInitResult {
  gatewayPageUrl: string;
  sessionKey: string;
  raw: Record<string, unknown>;
}

export interface SslCommerzValidationResult {
  isValid: boolean;
  transactionId: string;
  gatewayTransactionId: string;
  amount: number;
  status: string;
  raw: Record<string, unknown>;
}

function assertSslCommerzConfigured(): void {
  const { sslcommerz } = getPaymentGatewayConfigs();
  if (!sslcommerz.storeId || !sslcommerz.storePassword) {
    throw new AppError(
      'SSLCommerz credentials (SSLCOMMERZ_STORE_ID, SSLCOMMERZ_STORE_PASSWD) are not configured',
      503
    );
  }
}

export async function initiateSslCommerzPayment(
  input: SslCommerzInitInput
): Promise<SslCommerzInitResult> {
  assertSslCommerzConfigured();
  const { appBaseUrl, sslcommerz } = getPaymentGatewayConfigs();
  const routePrefix = input.callbackPrefix ?? '/api/donations/callbacks/sslcommerz';

  const formPayload = new URLSearchParams({
    store_id: sslcommerz.storeId,
    store_passwd: sslcommerz.storePassword,
    total_amount: input.amount.toFixed(2),
    currency: 'BDT',
    tran_id: input.transactionId,
    success_url: `${appBaseUrl}${routePrefix}/success`,
    fail_url: `${appBaseUrl}${routePrefix}/fail`,
    cancel_url: `${appBaseUrl}${routePrefix}/cancel`,
    ipn_url: `${appBaseUrl}${routePrefix}/ipn`,
    shipping_method: 'NO',
    product_name: `HDFB Donation - ${input.categoryName}`,
    product_category: input.categoryName,
    product_profile: 'non-physical-goods',
    cus_name: input.donorName,
    cus_email: 'donor@hdfb.org',
    cus_add1: 'Dhaka',
    cus_city: 'Dhaka',
    cus_country: 'Bangladesh',
    cus_phone: input.mobile,
  });

  if (input.multiCardName) {
    formPayload.set('multi_card_name', input.multiCardName);
  }

  const response = await axios.post<Record<string, unknown>>(
    sslcommerz.initUrl,
    formPayload.toString(),
    {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 15000,
    }
  );

  const data = response.data;
  if (data.status !== 'SUCCESS' || typeof data.GatewayPageURL !== 'string') {
    throw new AppError(
      `SSLCommerz initialization failed: ${String(data.failedreason ?? 'Unknown gateway error')}`,
      502
    );
  }

  return {
    gatewayPageUrl: data.GatewayPageURL,
    sessionKey: String(data.sessionkey ?? ''),
    raw: data,
  };
}

export async function validateSslCommerzTransaction(
  valId: string
): Promise<SslCommerzValidationResult> {
  assertSslCommerzConfigured();
  const { sslcommerz } = getPaymentGatewayConfigs();

  const response = await axios.get<Record<string, unknown>>(sslcommerz.validationUrl, {
    params: {
      val_id: valId,
      store_id: sslcommerz.storeId,
      store_passwd: sslcommerz.storePassword,
      format: 'json',
    },
    timeout: 15000,
  });

  const data = response.data;
  const status = String(data.status ?? '');
  const isValid = status === 'VALID' || status === 'VALIDATED';

  return {
    isValid,
    transactionId: String(data.tran_id ?? ''),
    gatewayTransactionId: String(data.bank_tran_id ?? data.val_id ?? valId),
    amount: Number(data.amount ?? 0),
    status,
    raw: data,
  };
}
