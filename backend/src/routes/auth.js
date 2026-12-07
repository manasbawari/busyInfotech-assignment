import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as authController from '../controllers/auth.js';

const router = Router();

router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/me', requireAuth, authController.getProfile);
router.get('/owners', requireAuth, requireRole('approver'), authController.listOwners);

export default router;
