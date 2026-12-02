import axios from 'axios';
import { getPaymentGatewayConfigs } from '../../config/payment';
import { AppError } from '../../utils/AppError';

export interface BkashCreateInput {
  transactionId: string;
  amount: number;
  mobile: string;
}

export interface BkashCreateResult {
  paymentID: string;
  bkashURL: string;
  raw: Record<string, unknown>;
}

export interface BkashExecutionResult {
  isCompleted: boolean;
  paymentID: string;
  trxID: string;
  merchantInvoiceNumber: string;
  amount: number;
  transactionStatus: string;
  raw: Record<string, unknown>;
}

function assertBkashConfigured(): void {
  const { bkash } = getPaymentGatewayConfigs();
  if (!bkash.appKey || !bkash.appSecret || !bkash.username || !bkash.password || !bkash.baseUrl) {
    throw new AppError(
      'bKash credentials (BKASH_APP_KEY, BKASH_APP_SECRET, BKASH_USERNAME, BKASH_PASSWORD, BKASH_BASE_URL) are not configured',
      503
    );
  }
}

export async function grantBkashToken(): Promise<string> {
  assertBkashConfigured();
  const { bkash } = getPaymentGatewayConfigs();

  const response = await axios.post<Record<string, unknown>>(
    `${bkash.baseUrl}/tokenized/checkout/token/grant`,
    {
      app_key: bkash.appKey,
      app_secret: bkash.appSecret,
    },
    {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        username: bkash.username,
        password: bkash.password,
      },
      timeout: 15000,
    }
  );

  const idToken = response.data?.id_token;
  if (typeof idToken !== 'string' || !idToken) {
    throw new AppError(
      `bKash grant token failed: ${String(response.data?.statusMessage ?? 'Missing id_token')}`,
      502
    );
  }
  return idToken;
}

export async function createBkashPayment(input: BkashCreateInput): Promise<BkashCreateResult> {
  assertBkashConfigured();
  const { appBaseUrl, bkash } = getPaymentGatewayConfigs();
  const idToken = await grantBkashToken();

  const response = await axios.post<Record<string, unknown>>(
    `${bkash.baseUrl}/tokenized/checkout/create`,
    {
      mode: '0011',
      payerReference: input.mobile,
      callbackURL: `${appBaseUrl}/api/donations/callbacks/bkash`,
      amount: input.amount.toFixed(2),
      currency: 'BDT',
      intent: 'sale',
      merchantInvoiceNumber: input.transactionId,
    },
    {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: idToken,
        'X-APP-Key': bkash.appKey,
      },
      timeout: 15000,
    }
  );

  const data = response.data;
  if (typeof data.paymentID !== 'string' || typeof data.bkashURL !== 'string') {
    throw new AppError(
      `bKash payment creation failed: ${String(data.statusMessage ?? 'Invalid gateway response')}`,
      502
    );
  }

  return {
    paymentID: data.paymentID,
    bkashURL: data.bkashURL,
    raw: data,
  };
}

export async function executeBkashPayment(paymentID: string): Promise<BkashExecutionResult> {
  assertBkashConfigured();
  const { bkash } = getPaymentGatewayConfigs();
  const idToken = await grantBkashToken();

  const execResponse = await axios.post<Record<string, unknown>>(
    `${bkash.baseUrl}/tokenized/checkout/execute`,
    { paymentID },
    {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: idToken,
        'X-APP-Key': bkash.appKey,
      },
      timeout: 15000,
    }
  );

  // Always verify via Query Payment endpoint before marking COMPLETED
  return queryBkashPayment(paymentID, idToken, execResponse.data);
}

export async function queryBkashPayment(
  paymentID: string,
  existingToken?: string,
  fallbackData?: Record<string, unknown>
): Promise<BkashExecutionResult> {
  assertBkashConfigured();
  const { bkash } = getPaymentGatewayConfigs();
  const idToken = existingToken ?? (await grantBkashToken());

  const queryResponse = await axios.post<Record<string, unknown>>(
    `${bkash.baseUrl}/tokenized/checkout/payment/status`,
    { paymentID },
    {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: idToken,
        'X-APP-Key': bkash.appKey,
      },
      timeout: 15000,
    }
  );

  const data = queryResponse.data ?? fallbackData ?? {};
  const transactionStatus = String(data.transactionStatus ?? '');

  return {
    isCompleted: transactionStatus === 'Completed',
    paymentID: String(data.paymentID ?? paymentID),
    trxID: String(data.trxID ?? ''),
    merchantInvoiceNumber: String(data.merchantInvoiceNumber ?? ''),
    amount: Number(data.amount ?? 0),
    transactionStatus,
    raw: data,
  };
}
