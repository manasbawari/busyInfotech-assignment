import { asyncHandler } from '../errors/AppError.js';
import * as requisitionService from '../services/requisition.js';

export const listRequisitions = asyncHandler(async (req, res) => {
  const result = await requisitionService.listRequisitions(req.user, req.query);
  res.json(result);
});

export const getRequisition = asyncHandler(async (req, res) => {
  const requisition = await requisitionService.getRequisitionById(req.user, req.params.id);
  res.json({ requisition });
});

export const createRequisition = asyncHandler(async (req, res) => {
  const requisition = await requisitionService.createRequisition(req.user, req.body || {});
  res.status(201).json({ requisition });
});

export const updateRequisition = asyncHandler(async (req, res) => {
  const requisition = await requisitionService.updateRequisition(
    req.user,
    req.params.id,
    req.body || {}
  );
  res.json({ requisition });
});

export const archiveRequisition = asyncHandler(async (req, res) => {
  const requisition = await requisitionService.setArchiveStatus(req.user, req.params.id, true);
  res.json({ requisition });
});

export const restoreRequisition = asyncHandler(async (req, res) => {
  const requisition = await requisitionService.setArchiveStatus(req.user, req.params.id, false);
  res.json({ requisition });
});

export const addLineItem = asyncHandler(async (req, res) => {
  const result = await requisitionService.addLineItem(req.user, req.params.id, req.body || {});
  res.status(201).json(result);
});

export const updateLineItem = asyncHandler(async (req, res) => {
  const result = await requisitionService.updateLineItem(
    req.user,
    req.params.id,
    req.params.lineId,
    req.body || {}
  );
  res.json(result);
});

export const deleteLineItem = asyncHandler(async (req, res) => {
  const result = await requisitionService.deleteLineItem(
    req.user,
    req.params.id,
    req.params.lineId
  );
  res.json(result);
});

export const addComment = asyncHandler(async (req, res) => {
  const comment = await requisitionService.addComment(
    req.user,
    req.params.id,
    req.body?.body ?? req.body?.comment
  );
  res.status(201).json({ comment });
});

export const exportOpenCommitmentsCsv = asyncHandler(async (req, res) => {
  if (req.query.format === 'xlsx') {
    const buffer = await requisitionService.exportOpenCommitmentsXlsx(req.query);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename="requisitions-export.xlsx"');
    return res.status(200).send(Buffer.from(buffer));
  }
  const csv = await requisitionService.exportOpenCommitmentsCsv(req.query);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="requisitions-export.csv"');
  res.status(200).send(csv);
});
