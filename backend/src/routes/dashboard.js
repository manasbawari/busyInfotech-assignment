import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as dashboardController from '../controllers/dashboard.js';

const router = Router();

router.use(requireAuth);

router.get('/', dashboardController.getDashboard);
router.get('/alerts', dashboardController.getOverdueAlerts);
router.post('/alerts/:id/dismiss', requireRole('approver'), dashboardController.dismissOverdueAlert);

export default router;
