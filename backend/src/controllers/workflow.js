import { asyncHandler } from '../errors/AppError.js';
import * as workflowService from '../services/workflow.js';

export const submitRequisition = asyncHandler(async (req, res) => {
  const requisition = await workflowService.submitRequisition(
    req.user,
    req.params.id,
    req.body?.version
  );
  res.json({ requisition });
});

export const approveRequisition = asyncHandler(async (req, res) => {
  const requisition = await workflowService.approveRequisition(
    req.user,
    req.params.id,
    req.body?.version
  );
  res.json({ requisition });
});

export const rejectRequisition = asyncHandler(async (req, res) => {
  const requisition = await workflowService.rejectRequisition(
    req.user,
    req.params.id,
    req.body?.reason,
    req.body?.version
  );
  res.json({ requisition });
});

export const bulkApproveRequisitions = asyncHandler(async (req, res) => {
  const report = await workflowService.bulkApproveRequisitions(
    req.user,
    req.body?.requisition_ids ?? req.body?.requisitionIds
  );
  res.json(report);
});

export const listApprovers = asyncHandler(async (_req, res) => {
  const approvers = await workflowService.listApprovers();
  res.json({ approvers });
});

export const addEligibleApprover = asyncHandler(async (req, res) => {
  const approver = await workflowService.addEligibleApprover(
    req.user,
    req.params.id,
    req.body?.approver_id ?? req.body?.approverId
  );
  res.status(201).json({ approver });
});

export const removeEligibleApprover = asyncHandler(async (req, res) => {
  const result = await workflowService.removeEligibleApprover(
    req.user,
    req.params.id,
    req.params.approverId
  );
  res.json(result);
});

export const markOrdered = asyncHandler(async (req, res) => {
  const requisition = await workflowService.markOrdered(
    req.user,
    req.params.id,
    req.body?.version
  );
  res.json({ requisition });
});

export const extendNeededByDate = asyncHandler(async (req, res) => {
  const requisition = await workflowService.extendNeededByDate(
    req.user,
    req.params.id,
    req.body?.needed_by_date ?? req.body?.neededByDate,
    req.body?.version
  );
  res.json({ requisition });
});

export const recordReceipt = asyncHandler(async (req, res) => {
  const result = await workflowService.recordReceipt(
    req.user,
    req.params.id,
    req.body || {}
  );
  res.status(201).json(result);
});
