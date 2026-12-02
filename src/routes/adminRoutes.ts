import { Router } from 'express';
import { ZodSchema } from 'zod';
import {
  getAdminDashboardStats,
  getAdminDonors,
  getAdminJobApplications,
  getAdminVolunteerApplications,
} from '../controllers/adminAnalyticsController';
import {
  changeOwnPassword,
  createAdmin,
  getCurrentAdmin,
  listAdmins,
  loginAdmin,
  updateAdminPassword,
} from '../controllers/adminAuthController';
import {
  careerCrud,
  categoryCrud,
  deletePartnerChecked,
  galleryCrud,
  getAdminSiteSettings,
  handleMediaUpload,
  heroSlideCrud,
  impactStatCrud,
  mouCrud,
  partnerCrud,
  projectCrud,
  savePartnersBulk,
  storyCrud,
  updateAdminSiteSettings,
} from '../controllers/cmsController';
import { downloadAdminInvoice } from '../controllers/donationController';
import { requireAdminAuth, requireRole } from '../middlewares/auth';
import { authLimiter } from '../middlewares/rateLimiter';
import { validateBody, validateQuery } from '../middlewares/validate';
import { uploadMedia } from '../services/uploadService';
import {
  adminLoginSchema,
  careerCreateSchema,
  careerPatchSchema,
  categoryCreateSchema,
  categoryPatchSchema,
  changeOwnPasswordSchema,
  createAdminSchema,
  galleryCreateSchema,
  galleryPatchSchema,
  heroSlideCreateSchema,
  heroSlidePatchSchema,
  impactStatCreateSchema,
  impactStatPatchSchema,
  mouCreateSchema,
  mouPatchSchema,
  partnerCreateSchema,
  partnerPatchSchema,
  partnersBulkSaveSchema,
  projectCreateSchema,
  projectPatchSchema,
  siteSettingsUpdateSchema,
  storyCreateSchema,
  storyPatchSchema,
  updateAdminPasswordSchema,
} from '../validators/cms.validators';
import { adminDonorsQuerySchema } from '../validators/public.validators';

const router = Router();

// Admin Authentication (Only login is unauthenticated; strictly 1-hour JWT, no refresh token)
router.post('/auth/login', authLimiter, validateBody(adminLoginSchema), loginAdmin);

// All routes below require a valid, non-expired (<= 1h) Admin JWT
router.use(requireAdminAuth);

// Admin Profile, Account Management (superadmin only) & Password Updates
router.get('/auth/me', getCurrentAdmin);
router.get('/admins', requireRole('superadmin'), listAdmins);
router.post(
  '/admins',
  requireRole('superadmin'),
  validateBody(createAdminSchema),
  createAdmin
);
router.get('/users', requireRole('superadmin'), listAdmins);
router.post(
  '/users',
  requireRole('superadmin'),
  validateBody(createAdminSchema),
  createAdmin
);
router.patch(
  '/users/change-password',
  requireRole('superadmin'),
  validateBody(changeOwnPasswordSchema),
  changeOwnPassword
);
router.patch(
  '/users/:id/password',
  requireRole('superadmin'),
  validateBody(updateAdminPasswordSchema),
  updateAdminPassword
);

// Helper to mount CRUD routes with strict bilingual validation
function mountCmsCrud(
  path: string,
  handlers: ReturnType<typeof import('../controllers/cmsCrudFactory').createCrudHandlers>,
  createSchema: ZodSchema,
  patchSchema: ZodSchema
): void {
  router.get(path, handlers.listAll);
  router.get(`${path}/:id`, handlers.getById);
  router.post(path, validateBody(createSchema), handlers.createItem);
  router.put(`${path}/:id`, validateBody(createSchema), handlers.updateItem);
  router.patch(`${path}/:id`, validateBody(patchSchema), handlers.updateItem);
  router.delete(`${path}/:id`, handlers.deleteItem);
}

mountCmsCrud('/categories', categoryCrud, categoryCreateSchema, categoryPatchSchema);
mountCmsCrud('/projects', projectCrud, projectCreateSchema, projectPatchSchema);
mountCmsCrud('/stories', storyCrud, storyCreateSchema, storyPatchSchema);
mountCmsCrud('/hero-slides', heroSlideCrud, heroSlideCreateSchema, heroSlidePatchSchema);
mountCmsCrud('/impact-stats', impactStatCrud, impactStatCreateSchema, impactStatPatchSchema);

// Partners bulk publish (enforces >= 5 active partner images) + CRUD
router.put(
  '/partners/bulk',
  validateBody(partnersBulkSaveSchema),
  savePartnersBulk
);
router.get('/partners', partnerCrud.listAll);
router.get('/partners/:id', partnerCrud.getById);
router.post('/partners', validateBody(partnerCreateSchema), partnerCrud.createItem);
router.put('/partners/:id', validateBody(partnerCreateSchema), partnerCrud.updateItem);
router.patch('/partners/:id', validateBody(partnerPatchSchema), partnerCrud.updateItem);
router.delete('/partners/:id', deletePartnerChecked);

mountCmsCrud('/mous', mouCrud, mouCreateSchema, mouPatchSchema);
mountCmsCrud('/gallery', galleryCrud, galleryCreateSchema, galleryPatchSchema);
mountCmsCrud('/careers', careerCrud, careerCreateSchema, careerPatchSchema);

// SiteSettings Singleton (Popup, Footer, YouTube Video, Legal Pages)
router.get('/settings', getAdminSiteSettings);
router.put('/settings', validateBody(siteSettingsUpdateSchema), updateAdminSiteSettings);
router.patch('/settings', validateBody(siteSettingsUpdateSchema), updateAdminSiteSettings);

// Media Upload
router.post('/upload', uploadMedia.single('file'), handleMediaUpload);

// Analytics, Donors & Applications
router.get('/dashboard-stats', getAdminDashboardStats);
router.get('/donors', validateQuery(adminDonorsQuerySchema), getAdminDonors);
router.get('/donations/:transactionId/invoice', downloadAdminInvoice);
router.get('/job-applications', getAdminJobApplications);
router.get('/volunteers', getAdminVolunteerApplications);

export default router;
