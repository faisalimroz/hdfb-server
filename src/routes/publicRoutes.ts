import { Router } from 'express';
import {
  banglaQrIpnCallback,
  bkashCallback,
  downloadPublicInvoice,
  getPublicDonationStatus,
  initiateDonation,
  nagadCallback,
  sslcommerzFailOrCancelCallback,
  sslcommerzIpnCallback,
  sslcommerzSuccessCallback,
} from '../controllers/donationController';
import {
  getHomePageData,
  getPublicCareerBySlug,
  getPublicCareers,
  getPublicCategories,
  getPublicGallery,
  getPublicHeroSlides,
  getPublicImpactStats,
  getPublicMoUs,
  getPublicPartners,
  getPublicProjectBySlug,
  getPublicProjects,
  getPublicSettings,
  getPublicStories,
  getPublicStoryBySlug,
  submitJobApplication,
  submitVolunteerApplication,
} from '../controllers/publicController';
import { publicSubmitLimiter } from '../middlewares/rateLimiter';
import { validateBody } from '../middlewares/validate';
import { uploadCv } from '../services/uploadService';
import {
  donationInitSchema,
  volunteerApplicationSchema,
} from '../validators/public.validators';

const router = Router();

// Public CMS Read Endpoints
router.get('/home', getHomePageData);
router.get('/categories', getPublicCategories);
router.get('/projects', getPublicProjects);
router.get('/projects/:slug', getPublicProjectBySlug);
router.get('/stories', getPublicStories);
router.get('/stories/:slug', getPublicStoryBySlug);
router.get('/hero-slides', getPublicHeroSlides);
router.get('/impact-stats', getPublicImpactStats);
router.get('/partners', getPublicPartners);
router.get('/mous', getPublicMoUs);
router.get('/gallery', getPublicGallery);
router.get('/careers', getPublicCareers);
router.get('/careers/:slug', getPublicCareerBySlug);
router.get('/settings', getPublicSettings);

// Public Applications (No Auth)
router.post(
  '/careers/:careerId/apply',
  publicSubmitLimiter,
  uploadCv.single('cv'),
  submitJobApplication
);
router.post(
  '/job-applications',
  publicSubmitLimiter,
  uploadCv.single('cv'),
  submitJobApplication
);
router.post(
  '/volunteers',
  publicSubmitLimiter,
  validateBody(volunteerApplicationSchema),
  submitVolunteerApplication
);

// Public Donations & Authentic Gateway Callbacks
router.post(
  '/donations/initiate',
  publicSubmitLimiter,
  validateBody(donationInitSchema),
  initiateDonation
);
router.get('/donations/:transactionId/status', getPublicDonationStatus);
router.get('/donations/:transactionId/invoice', downloadPublicInvoice);

// SSLCommerz Callbacks (POST & GET support)
router.post('/donations/callbacks/sslcommerz/success', sslcommerzSuccessCallback);
router.get('/donations/callbacks/sslcommerz/success', sslcommerzSuccessCallback);
router.post(
  '/donations/callbacks/sslcommerz/fail',
  sslcommerzFailOrCancelCallback('FAILED')
);
router.get(
  '/donations/callbacks/sslcommerz/fail',
  sslcommerzFailOrCancelCallback('FAILED')
);
router.post(
  '/donations/callbacks/sslcommerz/cancel',
  sslcommerzFailOrCancelCallback('CANCELLED')
);
router.get(
  '/donations/callbacks/sslcommerz/cancel',
  sslcommerzFailOrCancelCallback('CANCELLED')
);
router.post('/donations/callbacks/sslcommerz/ipn', sslcommerzIpnCallback);

// bKash Tokenized Checkout Callback
router.get('/donations/callbacks/bkash', bkashCallback);
router.post('/donations/callbacks/bkash', bkashCallback);

// Nagad Checkout Callback
router.get('/donations/callbacks/nagad', nagadCallback);
router.post('/donations/callbacks/nagad', nagadCallback);

// Bangla QR IPN / Webhook
router.post('/donations/callbacks/bangla-qr/ipn', banglaQrIpnCallback);

export default router;

