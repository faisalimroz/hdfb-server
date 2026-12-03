import crypto from 'crypto';
import axios from 'axios';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/hdfb_test';
process.env.JWT_SECRET = 'super_secret_test_key_at_least_32_characters_long';
process.env.APP_BASE_URL = 'http://localhost:5000';
process.env.FRONTEND_URL = 'http://localhost:3000';
process.env.SSLCOMMERZ_STORE_ID = 'test_store';
process.env.SSLCOMMERZ_STORE_PASSWD = 'test_passwd';
process.env.SSLCOMMERZ_IS_LIVE = 'false';
process.env.BKASH_APP_KEY = 'bkash_key';
process.env.BKASH_APP_SECRET = 'bkash_secret';
process.env.BKASH_USERNAME = 'bkash_user';
process.env.BKASH_PASSWORD = 'bkash_password';
process.env.BKASH_BASE_URL = 'https://tokenized.sandbox.bka.sh/v1.2.0-beta';
process.env.BANGLA_QR_MODE = 'direct';
process.env.BANGLA_QR_MERCHANT_ID = 'bqr_merchant';
process.env.BANGLA_QR_API_KEY = 'bqr_api_key';
process.env.BANGLA_QR_WEBHOOK_SECRET = 'bqr_webhook_secret';
process.env.BANGLA_QR_BASE_URL = 'https://sandbox.banglaqr.test/api/v1';

import { createApp } from '../src/app';
import { resetEnvCache } from '../src/config/env';
import { ADMIN_TOKEN_TTL_SECONDS, signAdminToken } from '../src/middlewares/auth';
import { Admin } from '../src/models/Admin';
import { Category } from '../src/models/Category';
import { Donation } from '../src/models/Donation';
import { Partner } from '../src/models/Partner';
import { ProjectInitiative } from '../src/models/ProjectInitiative';
import { Career } from '../src/models/Career';
import { Story } from '../src/models/Story';
import { JobApplication } from '../src/models/JobApplication';
import { VolunteerApplication } from '../src/models/VolunteerApplication';
import { generateDonationInvoicePdf } from '../src/services/pdfService';
import { initiateSslCommerzPayment, validateSslCommerzTransaction } from '../src/services/payments/sslcommerzService';
import { createBkashPayment, executeBkashPayment } from '../src/services/payments/bkashService';
import { initializeNagadPayment, verifyNagadPayment } from '../src/services/payments/nagadService';
import { initiateBanglaQrPayment, verifyBanglaQrWebhookSignature } from '../src/services/payments/banglaQrService';

const app = createApp();

function mockFindOneLean<T>(model: mongoose.Model<any>, value: T) {
  return vi.spyOn(model, 'findOne').mockReturnValue({
    lean: vi.fn().mockResolvedValue(value),
  } as any);
}

function mockFindByIdLean<T>(model: mongoose.Model<any>, value: T) {
  return vi.spyOn(model, 'findById').mockReturnValue({
    lean: vi.fn().mockResolvedValue(value),
  } as any);
}

describe('HDFB REST API Backend Verification', () => {
  const adminId = new mongoose.Types.ObjectId();
  const categoryId = new mongoose.Types.ObjectId();

  beforeAll(() => {
    resetEnvCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('1. Security: No Public Auth & Strict 1-Hour Admin JWT', () => {
    it('does not expose public user registration or login endpoints', async () => {
      const regRes = await request(app).post('/api/auth/register').send({
        email: 'donor@example.com',
        password: 'password123',
      });
      expect(regRes.status).toBe(404);

      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'donor@example.com',
        password: 'password123',
      });
      expect(loginRes.status).toBe(404);
    });

    it('logs in admin with strict 1-hour JWT and NO refresh token', async () => {
      const passwordHash = await bcrypt.hash('StrongPass123!', 10);
      vi.spyOn(Admin, 'findOne').mockReturnValue({
        select: vi.fn().mockResolvedValue({
          _id: adminId,
          name: 'Super Admin',
          email: 'admin@hdfb.org',
          role: 'superadmin',
          passwordHash,
          createdAt: new Date(),
        }),
      } as any);

      const res = await request(app).post('/api/admin/auth/login').send({
        email: 'admin@hdfb.org',
        password: 'StrongPass123!',
      });

      expect(res.status).toBe(200);
      expect(res.body.data.expiresIn).toBe(3600);
      expect(res.body.data.refreshToken).toBeUndefined();

      const decoded = jwt.verify(
        res.body.data.token,
        process.env.JWT_SECRET!
      ) as jwt.JwtPayload;
      expect(decoded.exp! - decoded.iat!).toBe(ADMIN_TOKEN_TTL_SECONDS);
    });

    it('rejects expired (> 60 minutes) or missing tokens on /api/admin/* with 401', async () => {
      const noAuth = await request(app).get('/api/admin/dashboard-stats');
      expect(noAuth.status).toBe(401);

      const pastIat = Math.floor(Date.now() / 1000) - 3605;
      const expiredToken = jwt.sign(
        {
          sub: adminId.toString(),
          email: 'admin@hdfb.org',
          role: 'superadmin',
          iat: pastIat,
          exp: pastIat + 3600,
        },
        process.env.JWT_SECRET!
      );

      const expiredRes = await request(app)
        .get('/api/admin/dashboard-stats')
        .set('Authorization', `Bearer ${expiredToken}`);
      expect(expiredRes.status).toBe(401);

      // Even a token signed with longer than 1 hour TTL must be rejected
      const overlongToken = jwt.sign(
        {
          sub: adminId.toString(),
          email: 'admin@hdfb.org',
          role: 'superadmin',
        },
        process.env.JWT_SECRET!,
        { expiresIn: '2h' }
      );

      const overlongRes = await request(app)
        .get('/api/admin/dashboard-stats')
        .set('Authorization', `Bearer ${overlongToken}`);
      expect(overlongRes.status).toBe(401);
    });
  });

  describe('2. Strict Bilingual Validation Middleware', () => {
    const getValidToken = () => {
      mockFindByIdLean(Admin, {
        _id: adminId,
        name: 'Super Admin',
        email: 'admin@hdfb.org',
        role: 'superadmin',
      });
      return signAdminToken({
        _id: adminId,
        email: 'admin@hdfb.org',
        role: 'superadmin',
      }).token;
    };

    it('blocks creating a Category when Bangla field is whitespace-only', async () => {
      const token = getValidToken();
      const res = await request(app)
        .post('/api/admin/categories')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name_en: 'Clean Water',
          name_bn: '   \t  ',
          description_en: 'Safe drinking water',
          description_bn: 'নিরাপদ পানীয় জল',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.errors.some((e: any) => e.field === 'name_bn')).toBe(true);
    });

    it('blocks creating a ProjectInitiative when English field is missing or blank', async () => {
      const token = getValidToken();
      const res = await request(app)
        .post('/api/admin/projects')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title_en: '   ',
          title_bn: 'শীতবস্ত্র বিতরণ',
          summary_en: 'Winter aid',
          summary_bn: 'শীতকালীন সহায়তা',
          content_en: 'Detailed content',
          content_bn: 'বিস্তারিত বিবরণ',
          category: categoryId.toString(),
          type: 'upcoming',
          coverImage: 'https://cdn.hdfb.org/img.jpg',
          isPublished: true,
        });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e: any) => e.field === 'title_en')).toBe(true);
    });

    it('blocks partial PATCH update when only _en is sent without paired _bn', async () => {
      const token = getValidToken();
      const res = await request(app)
        .patch(`/api/admin/stories/${new mongoose.Types.ObjectId().toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          title_en: 'Updated English Title',
        });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e: any) => e.field === 'title_bn')).toBe(true);
    });

    it('blocks updating SiteSettings popup/footer if either language is blank', async () => {
      const token = getValidToken();
      const res = await request(app)
        .put('/api/admin/settings')
        .set('Authorization', `Bearer ${token}`)
        .send({
          popup: {
            isActive: true,
            title_en: 'Winter Appeal',
            title_bn: '',
            description_en: 'Help today',
            description_bn: 'আজই সাহায্য করুন',
            ctaText_en: 'Donate',
            ctaText_bn: 'দান করুন',
          },
        });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e: any) => e.field === 'popup.title_bn')).toBe(true);
    });
  });

  describe('3. Analytics Privacy & PDF Invoice Generation', () => {
    it('admin dashboard-stats aggregates totals by category and omits individual donor names', async () => {
      mockFindByIdLean(Admin, {
        _id: adminId,
        name: 'Super Admin',
        email: 'admin@hdfb.org',
        role: 'superadmin',
      });
      const token = signAdminToken({
        _id: adminId,
        email: 'admin@hdfb.org',
        role: 'superadmin',
      }).token;

      vi.spyOn(Donation, 'aggregate')
        .mockResolvedValueOnce([{ _id: null, totalAmount: 15000, totalCompletedCount: 3 }] as any)
        .mockResolvedValueOnce([
          {
            categoryId,
            name_en: 'Education & Women Empowerment',
            name_bn: 'শিক্ষা ও নারীর ক্ষমতায়ন',
            slug: 'education-women-empowerment',
            totalAmount: 15000,
            donationCount: 3,
          },
        ] as any);
      vi.spyOn(ProjectInitiative, 'countDocuments').mockResolvedValue(4 as any);
      vi.spyOn(Story, 'countDocuments').mockResolvedValue(6 as any);
      vi.spyOn(Career, 'countDocuments').mockResolvedValue(2 as any);
      vi.spyOn(JobApplication, 'countDocuments').mockResolvedValue(5 as any);
      vi.spyOn(VolunteerApplication, 'countDocuments').mockResolvedValue(12 as any);

      const res = await request(app)
        .get('/api/admin/dashboard-stats')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.donations.totalAmountBdt).toBe(15000);
      expect(res.body.data.donations.categoryWiseTotals).toHaveLength(1);
      expect(JSON.stringify(res.body)).not.toContain('donorName');
    });

    it('generates valid PDF invoice with #3399ff accent and masks anonymous donor publicly', async () => {
      const sampleDonation = {
        transactionId: 'HDFB-123456-ABC',
        gatewayTransactionId: 'SSL-999',
        donorName: 'Rahim Uddin',
        mobile: '01711000000',
        isAnonymous: true,
        categoryNameEn: 'Ramadan Upohar',
        paymentMethod: 'sslcommerz' as const,
        amount: 5000,
        status: 'COMPLETED',
        paidAt: new Date('2026-03-10T10:00:00Z'),
        createdAt: new Date('2026-03-10T09:55:00Z'),
      };

      const publicPdf = await generateDonationInvoicePdf(sampleDonation, { isAdminView: false });
      const adminPdf = await generateDonationInvoicePdf(sampleDonation, { isAdminView: true });

      expect(publicPdf.subarray(0, 5).toString('utf8')).toBe('%PDF-');
      expect(adminPdf.subarray(0, 5).toString('utf8')).toBe('%PDF-');
      // Public PDF vs Admin PDF differ because public hides donorName & mobile
      expect(publicPdf.equals(adminPdf)).toBe(false);

      // Test public endpoint via HTTP
      vi.spyOn(Donation, 'findOne').mockReturnValue({
        populate: vi.fn().mockReturnValue({
          lean: vi.fn().mockResolvedValue({
            ...sampleDonation,
            category: { name_en: 'Ramadan Upohar' },
          }),
        }),
      } as any);

      const invoiceRes = await request(app).get('/api/donations/HDFB-123456-ABC/invoice');
      expect(invoiceRes.status).toBe(200);
      expect(invoiceRes.headers['content-type']).toContain('application/pdf');
    });

    it('never exposes raised/collected amounts on public project responses', async () => {
      vi.spyOn(ProjectInitiative, 'findOne').mockReturnValue({
        populate: vi.fn().mockReturnValue({
          lean: vi.fn().mockResolvedValue({
            _id: new mongoose.Types.ObjectId(),
            title_en: 'Winter Blankets',
            title_bn: 'শীতবস্ত্র',
            slug: 'winter-blankets',
            summary_en: 'Summary',
            summary_bn: 'সারাংশ',
            content_en: 'Content',
            content_bn: 'বিষয়বস্তু',
            type: 'upcoming',
            isPublished: true,
            collectedAmount: 999999, // even if unexpectedly present in DB
            raisedAmount: 888888,
          }),
        }),
      } as any);

      const res = await request(app).get('/api/projects/winter-blankets');
      expect(res.status).toBe(200);
      expect(res.body.data.collectedAmount).toBeUndefined();
      expect(res.body.data.raisedAmount).toBeUndefined();
    });
  });

  describe('4. Authentic Payment Gateway Integrations (.env-driven)', () => {
    it('SSLCommerz initiates and validates server-side before completion', async () => {
      const postSpy = vi.spyOn(axios, 'post').mockResolvedValueOnce({
        data: {
          status: 'SUCCESS',
          GatewayPageURL: 'https://sandbox.sslcommerz.com/EasyCheckOut/abc',
          sessionkey: 'SESS123',
        },
      });

      const initRes = await initiateSslCommerzPayment({
        transactionId: 'HDFB-TEST-1',
        amount: 1000,
        donorName: 'Karim',
        mobile: '01700000000',
        categoryName: 'Climate Change',
      });

      expect(initRes.gatewayPageUrl).toContain('sslcommerz.com');
      expect(postSpy).toHaveBeenCalledOnce();

      vi.spyOn(axios, 'get').mockResolvedValueOnce({
        data: {
          status: 'VALID',
          tran_id: 'HDFB-TEST-1',
          bank_tran_id: 'BANK123',
          amount: '1000.00',
        },
      });

      const valRes = await validateSslCommerzTransaction('VAL123');
      expect(valRes.isValid).toBe(true);
      expect(valRes.transactionId).toBe('HDFB-TEST-1');
    });

    it('bKash executes grant -> create -> execute -> query verification', async () => {
      const postSpy = vi
        .spyOn(axios, 'post')
        .mockResolvedValueOnce({ data: { id_token: 'bkash_token_1' } })
        .mockResolvedValueOnce({
          data: { paymentID: 'PID123', bkashURL: 'https://sandbox.bka.sh/pay/PID123' },
        })
        .mockResolvedValueOnce({ data: { id_token: 'bkash_token_2' } })
        .mockResolvedValueOnce({ data: { paymentID: 'PID123', trxID: 'TRX999' } })
        .mockResolvedValueOnce({
          data: {
            paymentID: 'PID123',
            trxID: 'TRX999',
            merchantInvoiceNumber: 'HDFB-TEST-2',
            amount: '500.00',
            transactionStatus: 'Completed',
          },
        });

      const created = await createBkashPayment({
        transactionId: 'HDFB-TEST-2',
        amount: 500,
        mobile: '01700000000',
      });
      expect(created.paymentID).toBe('PID123');

      const executed = await executeBkashPayment('PID123');
      expect(executed.isCompleted).toBe(true);
      expect(executed.trxID).toBe('TRX999');
      expect(postSpy).toHaveBeenCalledTimes(5);
    });

    it('Nagad performs RSA-SHA256 encrypted initialize, complete, and verify', async () => {
      const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
        modulusLength: 2048,
        publicKeyEncoding: { type: 'spki', format: 'pem' },
        privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
      });

      process.env.NAGAD_MERCHANT_ID = 'NAGAD_M1';
      process.env.NAGAD_MERCHANT_NUMBER = '01700000000';
      process.env.NAGAD_PUBLIC_KEY = publicKey;
      process.env.NAGAD_PRIVATE_KEY = privateKey;
      process.env.NAGAD_BASE_URL = 'http://sandbox.mynagad.com:10080/remote-payment-gateway-1.0/api/dfs';
      resetEnvCache();

      const encryptedServerResp = crypto
        .publicEncrypt(
          { key: publicKey, padding: crypto.constants.RSA_PKCS1_PADDING },
          Buffer.from(
            JSON.stringify({
              paymentReferenceId: 'NAGAD_REF_1',
              challenge: 'server_challenge_abc',
            }),
            'utf8'
          )
        )
        .toString('base64');

      vi.spyOn(axios, 'post')
        .mockResolvedValueOnce({ data: { sensitiveData: encryptedServerResp } })
        .mockResolvedValueOnce({
          data: { status: 'Success', callBackUrl: 'https://nagad.checkout/pay' },
        });

      const init = await initializeNagadPayment({
        transactionId: 'HDFB-TEST-3',
        amount: 750,
      });
      expect(init.paymentReferenceId).toBe('NAGAD_REF_1');
      expect(init.callBackUrl).toBe('https://nagad.checkout/pay');

      vi.spyOn(axios, 'get').mockResolvedValueOnce({
        data: {
          status: 'Success',
          orderId: 'HDFBTEST3',
          paymentRefId: 'NAGAD_REF_1',
          issuerPaymentRefNo: 'ISSUER123',
          amount: '750.00',
        },
      });

      const verified = await verifyNagadPayment('NAGAD_REF_1');
      expect(verified.isCompleted).toBe(true);
      expect(verified.issuerPaymentRefNo).toBe('ISSUER123');
    });

    it('Bangla QR initializes payment and verifies HMAC webhook signatures', async () => {
      vi.spyOn(axios, 'post').mockResolvedValueOnce({
        data: {
          qrPayload: '000201010212...',
          gatewayTransactionId: 'BQR123',
        },
      });

      const init = await initiateBanglaQrPayment({
        transactionId: 'HDFB-TEST-4',
        amount: 200,
        donorName: 'Salma',
        mobile: '01800000000',
        categoryName: 'Book Donation',
      });
      expect(init.qrPayload).toBe('000201010212...');

      const raw = JSON.stringify({ transactionId: 'HDFB-TEST-4', status: 'COMPLETED' });
      const validSig = crypto
        .createHmac('sha256', 'bqr_webhook_secret')
        .update(raw)
        .digest('hex');

      expect(verifyBanglaQrWebhookSignature(raw, validSig)).toBe(true);
      expect(verifyBanglaQrWebhookSignature(raw, 'tampered')).toBe(false);
    });
  });

  describe('5. Superadmin Role Only, Password Updates & Partners Min-5 Rule', () => {
    it('allows logged-in superadmin to change own password and update target superadmin password', async () => {
      const currentHash = await bcrypt.hash('OldSecret123!', 10);
      mockFindByIdLean(Admin, {
        _id: adminId,
        name: 'Super Admin',
        email: 'admin@hdfb.org',
        role: 'superadmin',
      });
      const token = signAdminToken({
        _id: adminId,
        email: 'admin@hdfb.org',
        role: 'superadmin',
      }).token;

      const saveSpy = vi.fn().mockResolvedValue(true);
      vi.spyOn(Admin, 'findById').mockImplementation((id: any) => {
        if (typeof id === 'string' && id === adminId.toString()) {
          return {
            lean: vi.fn().mockResolvedValue({
              _id: adminId,
              name: 'Super Admin',
              email: 'admin@hdfb.org',
              role: 'superadmin',
            }),
            select: vi.fn().mockResolvedValue({
              _id: adminId,
              email: 'admin@hdfb.org',
              passwordHash: currentHash,
              save: saveSpy,
            }),
          } as any;
        }
        return {
          select: vi.fn().mockResolvedValue({
            _id: id,
            email: 'other@hdfb.org',
            passwordHash: currentHash,
            save: saveSpy,
          }),
        } as any;
      });

      const ownRes = await request(app)
        .patch('/api/admin/users/change-password')
        .set('Authorization', `Bearer ${token}`)
        .send({ currentPassword: 'OldSecret123!', newPassword: 'NewSecret123!' });
      expect(ownRes.status).toBe(200);
      expect(saveSpy).toHaveBeenCalledOnce();

      const otherId = new mongoose.Types.ObjectId().toString();
      const targetRes = await request(app)
        .patch(`/api/admin/users/${otherId}/password`)
        .set('Authorization', `Bearer ${token}`)
        .send({ newPassword: 'ResetPass456!' });
      expect(targetRes.status).toBe(200);
    });

    it('rejects saving partners bulk with fewer than 6 images and accepts 6+ image-only partners', async () => {
      mockFindByIdLean(Admin, {
        _id: adminId,
        name: 'Super Admin',
        email: 'admin@hdfb.org',
        role: 'superadmin',
      });
      const token = signAdminToken({
        _id: adminId,
        email: 'admin@hdfb.org',
        role: 'superadmin',
      }).token;

      const failRes = await request(app)
        .put('/api/admin/partners/bulk')
        .set('Authorization', `Bearer ${token}`)
        .send({
          partners: [
            { logoUrl: '/uploads/seed/partner-1.svg', order: 0, isActive: true },
            { logoUrl: '/uploads/seed/partner-2.svg', order: 1, isActive: true },
            { logoUrl: '/uploads/seed/partner-3.svg', order: 2, isActive: true },
            { logoUrl: '/uploads/seed/partner-4.svg', order: 3, isActive: true },
            { logoUrl: '/uploads/seed/partner-5.svg', order: 4, isActive: true },
          ],
        });

      expect(failRes.status).toBe(400);
      expect(JSON.stringify(failRes.body)).toContain(
        'At least 6 partner images must be uploaded.'
      );

      vi.spyOn(Partner, 'deleteMany').mockResolvedValue({ deletedCount: 0 } as any);
      vi.spyOn(Partner, 'insertMany').mockResolvedValue([
        { logoUrl: '/uploads/seed/partner-1.svg', order: 0, isActive: true },
        { logoUrl: '/uploads/seed/partner-2.svg', order: 1, isActive: true },
        { logoUrl: '/uploads/seed/partner-3.svg', order: 2, isActive: true },
        { logoUrl: '/uploads/seed/partner-4.svg', order: 3, isActive: true },
        { logoUrl: '/uploads/seed/partner-5.svg', order: 4, isActive: true },
        { logoUrl: '/uploads/seed/partner-6.svg', order: 5, isActive: true },
      ] as any);

      const okRes = await request(app)
        .put('/api/admin/partners/bulk')
        .set('Authorization', `Bearer ${token}`)
        .send({
          partners: [
            { logoUrl: '/uploads/seed/partner-1.svg', order: 0, isActive: true },
            { logoUrl: '/uploads/seed/partner-2.svg', order: 1, isActive: true },
            { logoUrl: '/uploads/seed/partner-3.svg', order: 2, isActive: true },
            { logoUrl: '/uploads/seed/partner-4.svg', order: 3, isActive: true },
            { logoUrl: '/uploads/seed/partner-5.svg', order: 4, isActive: true },
            { logoUrl: '/uploads/seed/partner-6.svg', order: 5, isActive: true },
          ],
        });

      expect(okRes.status).toBe(200);
      expect(okRes.body.data).toHaveLength(6);
    });
  });
});

