import crypto from 'crypto';
import axios from 'axios';
import { getPaymentGatewayConfigs } from '../../config/payment';
import { AppError } from '../../utils/AppError';

export interface NagadInitInput {
  transactionId: string;
  amount: number;
  clientIp?: string;
}

export interface NagadInitResult {
  paymentReferenceId: string;
  callBackUrl: string;
  raw: Record<string, unknown>;
}

export interface NagadVerifyResult {
  isCompleted: boolean;
  orderId: string;
  paymentRefId: string;
  issuerPaymentRefNo: string;
  amount: number;
  status: string;
  raw: Record<string, unknown>;
}

function assertNagadConfigured(): void {
  const { nagad } = getPaymentGatewayConfigs();
  if (!nagad.merchantId || !nagad.publicKey || !nagad.privateKey || !nagad.baseUrl) {
    throw new AppError(
      'Nagad credentials (NAGAD_MERCHANT_ID, NAGAD_PUBLIC_KEY, NAGAD_PRIVATE_KEY, NAGAD_BASE_URL) are not configured',
      503
    );
  }
}

function formatNagadDateTime(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    String(date.getFullYear()) +
    pad(date.getMonth() + 1) +
    pad(date.getDate()) +
    pad(date.getHours()) +
    pad(date.getMinutes()) +
    pad(date.getSeconds())
  );
}

function encryptWithNagadPublicKey(payload: Record<string, unknown>, publicKeyPem: string): string {
  const buffer = Buffer.from(JSON.stringify(payload), 'utf8');
  const encrypted = crypto.publicEncrypt(
    {
      key: publicKeyPem,
      padding: crypto.constants.RSA_PKCS1_PADDING,
    },
    buffer
  );
  return encrypted.toString('base64');
}

function decryptWithMerchantPrivateKey(
  encryptedBase64: string,
  privateKeyPem: string
): Record<string, unknown> {
  const decrypted = crypto.privateDecrypt(
    {
      key: privateKeyPem,
      padding: crypto.constants.RSA_PKCS1_PADDING,
    },
    Buffer.from(encryptedBase64, 'base64')
  );
  return JSON.parse(decrypted.toString('utf8')) as Record<string, unknown>;
}

function signWithMerchantPrivateKey(payload: Record<string, unknown>, privateKeyPem: string): string {
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(JSON.stringify(payload));
  signer.end();
  return signer.sign(privateKeyPem, 'base64');
}

export async function initializeNagadPayment(input: NagadInitInput): Promise<NagadInitResult> {
  assertNagadConfigured();
  const { appBaseUrl, nagad } = getPaymentGatewayConfigs();

  const dateTime = formatNagadDateTime();
  const challenge = crypto.randomBytes(20).toString('hex');
  // Nagad orderId must be alphanumeric (max 20 chars typically)
  const orderId = input.transactionId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20);

  const sensitiveDataPayload = {
    merchantId: nagad.merchantId,
    datetime: dateTime,
    orderId,
    challenge,
  };

  const sensitiveData = encryptWithNagadPublicKey(sensitiveDataPayload, nagad.publicKey);
  const signature = signWithMerchantPrivateKey(sensitiveDataPayload, nagad.privateKey);

  const commonHeaders = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-KM-Api-Version': 'v-0.2.0',
    'X-KM-IP-V4': input.clientIp || '127.0.0.1',
    'X-KM-Client-Type': 'PC_WEB',
  };

  const initResponse = await axios.post<Record<string, unknown>>(
    `${nagad.baseUrl}/check-out/initialize/${nagad.merchantId}/${orderId}`,
    {
      accountNumber: nagad.merchantNumber,
      dateTime,
      sensitiveData,
      signature,
    },
    { headers: commonHeaders, timeout: 15000 }
  );

  const initData = initResponse.data;
  if (typeof initData.sensitiveData !== 'string') {
    throw new AppError(
      `Nagad initialization failed: ${String(initData.message ?? 'Missing sensitiveData')}`,
      502
    );
  }

  const decryptedInit = decryptWithMerchantPrivateKey(initData.sensitiveData, nagad.privateKey);
  const paymentReferenceId = String(decryptedInit.paymentReferenceId ?? '');
  const serverChallenge = String(decryptedInit.challenge ?? '');

  if (!paymentReferenceId || !serverChallenge) {
    throw new AppError('Nagad initialization returned invalid paymentReferenceId/challenge', 502);
  }

  const completeSensitivePayload = {
    merchantId: nagad.merchantId,
    orderId,
    currencyCode: '050', // BDT ISO-4217 numeric code
    amount: input.amount.toFixed(2),
    challenge: serverChallenge,
  };

  const completeResponse = await axios.post<Record<string, unknown>>(
    `${nagad.baseUrl}/check-out/complete/${paymentReferenceId}`,
    {
      sensitiveData: encryptWithNagadPublicKey(completeSensitivePayload, nagad.publicKey),
      signature: signWithMerchantPrivateKey(completeSensitivePayload, nagad.privateKey),
      merchantCallbackURL: `${appBaseUrl}/api/donations/callbacks/nagad?transactionId=${encodeURIComponent(
        input.transactionId
      )}`,
      additionalMerchantInfo: {
        transactionId: input.transactionId,
      },
    },
    { headers: commonHeaders, timeout: 15000 }
  );

  const completeData = completeResponse.data;
  if (completeData.status !== 'Success' || typeof completeData.callBackUrl !== 'string') {
    throw new AppError(
      `Nagad complete checkout failed: ${String(completeData.message ?? 'Unknown error')}`,
      502
    );
  }

  return {
    paymentReferenceId,
    callBackUrl: completeData.callBackUrl,
    raw: completeData,
  };
}

export async function verifyNagadPayment(paymentRefId: string): Promise<NagadVerifyResult> {
  assertNagadConfigured();
  const { nagad } = getPaymentGatewayConfigs();

  const response = await axios.get<Record<string, unknown>>(
    `${nagad.baseUrl}/verify/payment/${encodeURIComponent(paymentRefId)}`,
    {
      headers: {
        Accept: 'application/json',
        'X-KM-Api-Version': 'v-0.2.0',
        'X-KM-Client-Type': 'PC_WEB',
      },
      timeout: 15000,
    }
  );

  const data = response.data;
  const status = String(data.status ?? '');

  return {
    isCompleted: status === 'Success',
    orderId: String(data.orderId ?? ''),
    paymentRefId: String(data.paymentRefId ?? paymentRefId),
    issuerPaymentRefNo: String(data.issuerPaymentRefNo ?? ''),
    amount: Number(data.amount ?? 0),
    status,
    raw: data,
  };
}
