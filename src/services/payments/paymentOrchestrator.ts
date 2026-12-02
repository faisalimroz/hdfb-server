import { PaymentMethod } from '../../models/Donation';
import { initiateBanglaQrPayment } from './banglaQrService';
import { createBkashPayment } from './bkashService';
import { initializeNagadPayment } from './nagadService';
import { initiateSslCommerzPayment } from './sslcommerzService';

export interface InitiateGatewayPaymentInput {
  paymentMethod: PaymentMethod;
  transactionId: string;
  amount: number;
  donorName: string;
  mobile: string;
  categoryName: string;
  clientIp?: string;
}

export interface InitiateGatewayPaymentOutput {
  paymentMethod: PaymentMethod;
  redirectUrl?: string;
  qrPayload?: string;
  gatewayReferenceId?: string;
  gatewayResponse: Record<string, unknown>;
}

export async function initiateGatewayPayment(
  input: InitiateGatewayPaymentInput
): Promise<InitiateGatewayPaymentOutput> {
  switch (input.paymentMethod) {
    case 'sslcommerz': {
      const res = await initiateSslCommerzPayment({
        transactionId: input.transactionId,
        amount: input.amount,
        donorName: input.donorName,
        mobile: input.mobile,
        categoryName: input.categoryName,
      });
      return {
        paymentMethod: 'sslcommerz',
        redirectUrl: res.gatewayPageUrl,
        gatewayReferenceId: res.sessionKey,
        gatewayResponse: res.raw,
      };
    }

    case 'bkash': {
      const res = await createBkashPayment({
        transactionId: input.transactionId,
        amount: input.amount,
        mobile: input.mobile,
      });
      return {
        paymentMethod: 'bkash',
        redirectUrl: res.bkashURL,
        gatewayReferenceId: res.paymentID,
        gatewayResponse: res.raw,
      };
    }

    case 'nagad': {
      const res = await initializeNagadPayment({
        transactionId: input.transactionId,
        amount: input.amount,
        clientIp: input.clientIp,
      });
      return {
        paymentMethod: 'nagad',
        redirectUrl: res.callBackUrl,
        gatewayReferenceId: res.paymentReferenceId,
        gatewayResponse: res.raw,
      };
    }

    case 'bangla_qr': {
      const res = await initiateBanglaQrPayment({
        transactionId: input.transactionId,
        amount: input.amount,
        donorName: input.donorName,
        mobile: input.mobile,
        categoryName: input.categoryName,
      });
      return {
        paymentMethod: 'bangla_qr',
        redirectUrl: res.checkoutUrl,
        qrPayload: res.qrPayload,
        gatewayReferenceId: res.gatewayRefId,
        gatewayResponse: res.raw,
      };
    }
  }
}

