import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { getPaymentGatewayConfigs } from '../config/payment';
import { Category } from '../models/Category';
import { Donation, PaymentMethod } from '../models/Donation';
import { ProjectInitiative } from '../models/ProjectInitiative';
import {
  verifyBanglaQrPayment,
  verifyBanglaQrWebhookSignature,
} from '../services/payments/banglaQrService';
import { executeBkashPayment } from '../services/payments/bkashService';
import { verifyNagadPayment } from '../services/payments/nagadService';
import { initiateGatewayPayment } from '../services/payments/paymentOrchestrator';
import { validateSslCommerzTransaction } from '../services/payments/sslcommerzService';
import { generateDonationInvoicePdf } from '../services/pdfService';
import { AppError } from '../utils/AppError';

function generateTransactionId(): string {
  return `HDFB-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export async function initiateDonation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { donorName, mobile, isAnonymous, category, projectId, amount, paymentMethod } =
      req.body as {
        donorName: string;
        mobile: string;
        isAnonymous: boolean;
        category: string;
        projectId?: string;
        amount: number;
        paymentMethod: PaymentMethod;
      };

    const categoryDoc = await Category.findOne({ _id: category, isActive: true }).lean();
    if (!categoryDoc) {
      throw new AppError('Selected donation category not found or inactive', 400, [
        { field: 'category', message: 'Invalid or inactive donation category' },
      ]);
    }

    if (projectId) {
      const projectDoc = await ProjectInitiative.findOne({
        _id: projectId,
        isPublished: true,
      }).lean();
      if (!projectDoc) {
        throw new AppError('Referenced project not found or not published', 400, [
          { field: 'projectId', message: 'Invalid projectId' },
        ]);
      }
    }

    const transactionId = generateTransactionId();

    const donation = await Donation.create({
      transactionId,
      donorName,
      mobile,
      isAnonymous,
      category,
      ...(projectId ? { projectId } : {}),
      amount,
      paymentMethod,
      status: 'PENDING',
    });

    try {
      const gatewayResult = await initiateGatewayPayment({
        paymentMethod,
        transactionId,
        amount,
        donorName,
        mobile,
        categoryName: categoryDoc.name_en,
        clientIp: req.ip,
      });

      donation.gatewayTransactionId = gatewayResult.gatewayReferenceId ?? '';
      donation.gatewayResponse = gatewayResult.gatewayResponse;
      await donation.save();

      res.status(201).json({
        success: true,
        message: 'Donation session initiated',
        data: {
          transactionId: donation.transactionId,
          paymentMethod: donation.paymentMethod,
          amount: donation.amount,
          status: donation.status,
          redirectUrl: gatewayResult.redirectUrl ?? null,
          qrPayload: gatewayResult.qrPayload ?? null,
        },
      });
    } catch (gatewayErr) {
      donation.status = 'FAILED';
      donation.gatewayResponse = {
        error: gatewayErr instanceof Error ? gatewayErr.message : 'Gateway initiation failed',
      };
      await donation.save();
      throw gatewayErr;
    }
  } catch (err) {
    next(err);
  }
}

export async function getPublicDonationStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const donation = await Donation.findOne({ transactionId: req.params.transactionId })
      .populate('category', 'name_en name_bn slug')
      .lean();

    if (!donation) {
      throw new AppError('Donation transaction not found', 404);
    }

    res.status(200).json({
      success: true,
      data: {
        transactionId: donation.transactionId,
        gatewayTransactionId: donation.gatewayTransactionId,
        donorName: donation.isAnonymous ? 'Anonymous Donor' : donation.donorName,
        isAnonymous: donation.isAnonymous,
        category: donation.category,
        amount: donation.amount,
        paymentMethod: donation.paymentMethod,
        status: donation.status,
        paidAt: donation.paidAt,
        createdAt: donation.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

function sendCallbackOutcome(
  req: Request,
  res: Response,
  status: 'COMPLETED' | 'FAILED' | 'CANCELLED',
  transactionId: string
): void {
  const { frontendUrl } = getPaymentGatewayConfigs();
  if (req.headers.accept?.includes('application/json') || req.query.format === 'json') {
    res.status(200).json({
      success: status === 'COMPLETED',
      data: { transactionId, status },
    });
    return;
  }

  const targetPath =
    status === 'COMPLETED'
      ? `/donate/success?transactionId=${encodeURIComponent(transactionId)}`
      : status === 'CANCELLED'
        ? `/donate/cancel?transactionId=${encodeURIComponent(transactionId)}`
        : `/donate/fail?transactionId=${encodeURIComponent(transactionId)}`;

  res.redirect(`${frontendUrl}${targetPath}`);
}

export async function sslcommerzSuccessCallback(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tranId = String(req.body.tran_id || req.query.tran_id || '');
    const valId = String(req.body.val_id || req.query.val_id || '');

    if (!tranId || !valId) {
      throw new AppError('Missing tran_id or val_id in SSLCommerz callback', 400);
    }

    const donation = await Donation.findOne({ transactionId: tranId });
    if (!donation) {
      throw new AppError('Donation transaction not found', 404);
    }

    // Server-side Order Validation API check
    const validation = await validateSslCommerzTransaction(valId);

    if (
      !validation.isValid ||
      validation.transactionId !== donation.transactionId ||
      Math.abs(validation.amount - donation.amount) > 0.01
    ) {
      donation.status = 'FAILED';
      donation.gatewayResponse = validation.raw;
      await donation.save();
      sendCallbackOutcome(req, res, 'FAILED', donation.transactionId);
      return;
    }

    if (donation.status !== 'COMPLETED') {
      donation.status = 'COMPLETED';
      donation.gatewayTransactionId = validation.gatewayTransactionId;
      donation.gatewayResponse = validation.raw;
      donation.paidAt = new Date();
      await donation.save();
    }

    sendCallbackOutcome(req, res, 'COMPLETED', donation.transactionId);
  } catch (err) {
    next(err);
  }
}

export function sslcommerzFailOrCancelCallback(
  status: 'FAILED' | 'CANCELLED'
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const tranId = String(req.body.tran_id || req.query.tran_id || '');
      if (tranId) {
        const donation = await Donation.findOne({ transactionId: tranId });
        if (donation && donation.status === 'PENDING') {
          donation.status = status;
          donation.gatewayResponse = req.body;
          await donation.save();
        }
      }
      sendCallbackOutcome(req, res, status, tranId);
    } catch (err) {
      next(err);
    }
  };
}

export async function sslcommerzIpnCallback(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tranId = String(req.body.tran_id || '');
    const valId = String(req.body.val_id || '');
    const status = String(req.body.status || '');

    if (!tranId) {
      throw new AppError('Missing tran_id in SSLCommerz IPN', 400);
    }

    const donation = await Donation.findOne({ transactionId: tranId });
    if (!donation) {
      throw new AppError('Donation transaction not found', 404);
    }

    if (valId && (status === 'VALID' || status === 'VALIDATED')) {
      const validation = await validateSslCommerzTransaction(valId);
      if (
        validation.isValid &&
        validation.transactionId === donation.transactionId &&
        Math.abs(validation.amount - donation.amount) <= 0.01
      ) {
        if (donation.status !== 'COMPLETED') {
          donation.status = 'COMPLETED';
          donation.gatewayTransactionId = validation.gatewayTransactionId;
          donation.gatewayResponse = validation.raw;
          donation.paidAt = new Date();
          await donation.save();
        }
      }
    } else if (donation.status === 'PENDING' && (status === 'FAILED' || status === 'CANCELLED')) {
      donation.status = status === 'CANCELLED' ? 'CANCELLED' : 'FAILED';
      donation.gatewayResponse = req.body;
      await donation.save();
    }

    res.status(200).json({ success: true, message: 'IPN processed' });
  } catch (err) {
    next(err);
  }
}

export async function bkashCallback(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const paymentID = String(req.query.paymentID || req.body.paymentID || '');
    const callbackStatus = String(req.query.status || req.body.status || '').toLowerCase();

    if (!paymentID) {
      throw new AppError('Missing paymentID in bKash callback', 400);
    }

    const donation = await Donation.findOne({ gatewayTransactionId: paymentID });
    if (!donation) {
      throw new AppError('Donation for bKash paymentID not found', 404);
    }

    if (callbackStatus === 'cancel') {
      if (donation.status === 'PENDING') {
        donation.status = 'CANCELLED';
        await donation.save();
      }
      sendCallbackOutcome(req, res, 'CANCELLED', donation.transactionId);
      return;
    }

    if (callbackStatus === 'failure') {
      if (donation.status === 'PENDING') {
        donation.status = 'FAILED';
        await donation.save();
      }
      sendCallbackOutcome(req, res, 'FAILED', donation.transactionId);
      return;
    }

    // Execute + Query Payment verification
    const execution = await executeBkashPayment(paymentID);
    if (
      !execution.isCompleted ||
      execution.merchantInvoiceNumber !== donation.transactionId ||
      Math.abs(execution.amount - donation.amount) > 0.01
    ) {
      donation.status = 'FAILED';
      donation.gatewayResponse = execution.raw;
      await donation.save();
      sendCallbackOutcome(req, res, 'FAILED', donation.transactionId);
      return;
    }

    if (donation.status !== 'COMPLETED') {
      donation.status = 'COMPLETED';
      donation.gatewayTransactionId = execution.trxID || execution.paymentID;
      donation.gatewayResponse = execution.raw;
      donation.paidAt = new Date();
      await donation.save();
    }

    sendCallbackOutcome(req, res, 'COMPLETED', donation.transactionId);
  } catch (err) {
    next(err);
  }
}

export async function nagadCallback(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const paymentRefId = String(req.query.payment_ref_id || req.body.payment_ref_id || '');
    const transactionId = String(req.query.transactionId || '');
    const callbackStatus = String(req.query.status || req.body.status || '');

    if (!paymentRefId) {
      throw new AppError('Missing payment_ref_id in Nagad callback', 400);
    }

    const donation = await Donation.findOne(
      transactionId ? { transactionId } : { gatewayTransactionId: paymentRefId }
    );
    if (!donation) {
      throw new AppError('Donation for Nagad payment not found', 404);
    }

    if (callbackStatus.toLowerCase() === 'cancelled' || callbackStatus.toLowerCase() === 'aborted') {
      if (donation.status === 'PENDING') {
        donation.status = 'CANCELLED';
        await donation.save();
      }
      sendCallbackOutcome(req, res, 'CANCELLED', donation.transactionId);
      return;
    }

    const verified = await verifyNagadPayment(paymentRefId);
    if (!verified.isCompleted || Math.abs(verified.amount - donation.amount) > 0.01) {
      donation.status = 'FAILED';
      donation.gatewayResponse = verified.raw;
      await donation.save();
      sendCallbackOutcome(req, res, 'FAILED', donation.transactionId);
      return;
    }

    if (donation.status !== 'COMPLETED') {
      donation.status = 'COMPLETED';
      donation.gatewayTransactionId = verified.issuerPaymentRefNo || verified.paymentRefId;
      donation.gatewayResponse = verified.raw;
      donation.paidAt = new Date();
      await donation.save();
    }

    sendCallbackOutcome(req, res, 'COMPLETED', donation.transactionId);
  } catch (err) {
    next(err);
  }
}

export async function banglaQrIpnCallback(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawBody = JSON.stringify(req.body ?? {});
    const signature = req.header('x-signature') || req.header('x-banglaqr-signature');
    if (!verifyBanglaQrWebhookSignature(rawBody, signature)) {
      throw new AppError('Invalid Bangla QR webhook signature', 401);
    }

    const transactionId = String(req.body.transactionId || req.body.tran_id || '');
    if (!transactionId) {
      throw new AppError('Missing transactionId in Bangla QR IPN', 400);
    }

    const donation = await Donation.findOne({ transactionId });
    if (!donation) {
      throw new AppError('Donation transaction not found', 404);
    }

    const verified = await verifyBanglaQrPayment(transactionId);
    if (!verified.isCompleted || Math.abs(verified.amount - donation.amount) > 0.01) {
      if (donation.status === 'PENDING') {
        donation.status = 'FAILED';
        donation.gatewayResponse = verified.raw;
        await donation.save();
      }
      res.status(200).json({ success: false, status: donation.status });
      return;
    }

    if (donation.status !== 'COMPLETED') {
      donation.status = 'COMPLETED';
      donation.gatewayTransactionId =
        verified.gatewayTransactionId || donation.gatewayTransactionId;
      donation.gatewayResponse = verified.raw;
      donation.paidAt = new Date();
      await donation.save();
    }

    res.status(200).json({ success: true, status: donation.status });
  } catch (err) {
    next(err);
  }
}

async function sendDonationInvoicePdf(
  transactionId: string,
  res: Response,
  isAdminView: boolean
): Promise<void> {
  const donation = await Donation.findOne({ transactionId })
    .populate<{ category: { name_en: string } }>('category', 'name_en')
    .lean();

  if (!donation) {
    throw new AppError('Donation transaction not found', 404);
  }

  if (donation.status !== 'COMPLETED') {
    throw new AppError(
      `PDF invoice is only available for COMPLETED donations (current status: ${donation.status})`,
      400
    );
  }

  const pdfBuffer = await generateDonationInvoicePdf(
    {
      transactionId: donation.transactionId,
      gatewayTransactionId: donation.gatewayTransactionId,
      donorName: donation.donorName,
      mobile: donation.mobile,
      isAnonymous: donation.isAnonymous,
      categoryNameEn: donation.category?.name_en ?? 'General Fund',
      paymentMethod: donation.paymentMethod,
      amount: donation.amount,
      status: donation.status,
      paidAt: donation.paidAt,
      createdAt: donation.createdAt,
    },
    { isAdminView }
  );

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="HDFB-Receipt-${donation.transactionId}.pdf"`
  );
  res.setHeader('Content-Length', pdfBuffer.length.toString());
  res.status(200).send(pdfBuffer);
}

export async function downloadPublicInvoice(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await sendDonationInvoicePdf(String(req.params.transactionId), res, false);
  } catch (err) {
    next(err);
  }
}

export async function downloadAdminInvoice(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await sendDonationInvoicePdf(String(req.params.transactionId), res, true);
  } catch (err) {
    next(err);
  }
}
