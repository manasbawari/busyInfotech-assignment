import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as requisitionController from '../controllers/requisition.js';

const router = Router();

// Public (<10k rows) filtered CSV/XLSX export
router.get('/export/open-commitments', requisitionController.exportOpenCommitmentsCsv);

router.use(requireAuth);

router.get('/', requisitionController.listRequisitions);
router.post('/', requireRole('requester'), requisitionController.createRequisition);

router.get('/:id', requisitionController.getRequisition);
router.patch('/:id', requireRole('requester'), requisitionController.updateRequisition);
router.post('/:id/archive', requireRole('requester'), requisitionController.archiveRequisition);
router.post('/:id/restore', requireRole('requester'), requisitionController.restoreRequisition);

router.post('/:id/lines', requireRole('requester'), requisitionController.addLineItem);
router.patch('/:id/lines/:lineId', requireRole('requester'), requisitionController.updateLineItem);
router.delete('/:id/lines/:lineId', requireRole('requester'), requisitionController.deleteLineItem);

router.post('/:id/comments', requisitionController.addComment);

export default router;
