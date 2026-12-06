import { asyncHandler } from '../errors/AppError.js';
import * as authService from '../services/auth.js';

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body || {});
  res.json(result);
});

export const getProfile = asyncHandler(async (req, res) => {
  const user = await authService.getProfile(req.user.id);
  res.json({ user });
});
