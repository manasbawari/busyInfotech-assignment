import { asyncHandler, ValidationError } from '../errors/AppError.js';
import * as catalogService from '../services/catalog.js';

export const listDepartments = asyncHandler(async (_req, res) => {
  const departments = await catalogService.listDepartments();
  res.json({ departments });
});

export const createDepartment = asyncHandler(async (req, res) => {
  const department = await catalogService.createDepartment(req.user, req.body?.name);
  res.status(201).json({ department });
});

export const listVendors = asyncHandler(async (req, res) => {
  const vendors = await catalogService.listVendors({
    activeOnly: req.query.activeOnly === 'true',
  });
  res.json({ vendors });
});

export const createVendor = asyncHandler(async (req, res) => {
  const vendor = await catalogService.createVendor(req.user, req.body?.name);
  res.status(201).json({ vendor });
});

export const listCatalogItems = asyncHandler(async (req, res) => {
  const items = await catalogService.listCatalogItems({
    vendorId: req.query.vendorId,
    activeOnly: req.query.activeOnly === 'true',
  });
  res.json({ items });
});

export const createCatalogItem = asyncHandler(async (req, res) => {
  const item = await catalogService.createCatalogItem(req.user, req.body || {});
  res.status(201).json({ item });
});

export const setCatalogItemActive = asyncHandler(async (req, res) => {
  if (typeof req.body?.is_active !== 'boolean') {
    throw new ValidationError('is_active must be a boolean');
  }
  const item = await catalogService.setCatalogItemActive(
    req.user,
    req.params.id,
    req.body.is_active
  );
  res.json({ item });
});

export const listBudgets = asyncHandler(async (req, res) => {
  const data = await catalogService.listBudgets(req.query.quarter || req.query.fiscal_quarter);
  res.json(data);
});

export const upsertBudget = asyncHandler(async (req, res) => {
  const budget = await catalogService.upsertBudget(req.user, req.body || {});
  res.json({ budget });
});
