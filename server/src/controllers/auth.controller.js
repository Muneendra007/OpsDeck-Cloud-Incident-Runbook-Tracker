import * as authService from '../services/auth.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Account registered successfully',
    data: result,
  });
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);
  return sendSuccess(res, {
    message: 'Signed in successfully',
    data: result,
  });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    message: 'Current user fetched',
    data: { user: req.user },
  });
});

export const listResponders = asyncHandler(async (_req, res) => {
  const responders = await authService.listResponders();
  return sendSuccess(res, {
    message: 'Responders fetched',
    data: responders,
  });
});
