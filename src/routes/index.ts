import { Router } from 'express';
import adminRoutes from './adminRoutes';
import publicRoutes from './publicRoutes';

const router = Router();

router.use('/admin', adminRoutes);
router.use('/', publicRoutes);

export default router;

