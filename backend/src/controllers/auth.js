import { asyncHandler } from '../errors/AppError.js';
import * as authService from '../services/auth.js';

export const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body || {});
  res.status(201).json(result);
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body || {});
  res.json(result);
});

export const getProfile = asyncHandler(async (req, res) => {
  const user = await authService.getProfile(req.user.id);
  res.json({ user });
});

export const listOwners = asyncHandler(async (_req, res) => {
  const owners = await authService.listOwners();
  res.json({ owners });
});
