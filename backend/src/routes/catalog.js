import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as catalogController from '../controllers/catalog.js';

const router = Router();

router.use(requireAuth);

router.get('/departments', catalogController.listDepartments);
router.post('/departments', requireRole('approver'), catalogController.createDepartment);

router.get('/vendors', catalogController.listVendors);
router.post('/vendors', requireRole('approver'), catalogController.createVendor);

router.get('/items', catalogController.listCatalogItems);
router.post('/items', requireRole('approver'), catalogController.createCatalogItem);
router.patch('/items/:id/active', requireRole('approver'), catalogController.setCatalogItemActive);

router.get('/budgets', catalogController.listBudgets);
router.put('/budgets', requireRole('approver'), catalogController.upsertBudget);

export default router;
