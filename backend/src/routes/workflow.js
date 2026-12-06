import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as workflowController from '../controllers/workflow.js';

const router = Router();

router.use(requireAuth);

// Static routes must precede /:id
router.get('/approvers', requireRole('approver'), workflowController.listApprovers);
router.post('/bulk-approve', requireRole('approver'), workflowController.bulkApproveRequisitions);

router.post('/:id/submit', requireRole('requester'), workflowController.submitRequisition);
router.post('/:id/approve', requireRole('approver'), workflowController.approveRequisition);
router.post('/:id/reject', requireRole('approver'), workflowController.rejectRequisition);
router.post('/:id/order', requireRole('approver'), workflowController.markOrdered);
router.patch('/:id/needed-by-date', requireRole('approver'), workflowController.extendNeededByDate);
router.post('/:id/receipts', requireRole('approver'), workflowController.recordReceipt);

router.post('/:id/approvers', requireRole('approver'), workflowController.addEligibleApprover);
router.delete(
  '/:id/approvers/:approverId',
  requireRole('approver'),
  workflowController.removeEligibleApprover
);

export default router;
