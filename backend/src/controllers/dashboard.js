import { asyncHandler } from '../errors/AppError.js';
import * as dashboardService from '../services/dashboard.js';

export const getDashboard = asyncHandler(async (req, res) => {
  const data = await dashboardService.getDashboardData(
    req.user,
    req.query.quarter || req.query.fiscal_quarter
  );
  res.json(data);
});

export const getOverdueAlerts = asyncHandler(async (req, res) => {
  const result = await dashboardService.getOverdueAlerts(req.user);
  res.json(result);
});

export const dismissOverdueAlert = asyncHandler(async (req, res) => {
  const result = await dashboardService.dismissOverdueAlert(req.user, req.params.id);
  res.json(result);
});
