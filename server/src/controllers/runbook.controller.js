import * as runbookService from '../services/runbook.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listRunbooks = asyncHandler(async (req, res) => {
  const runbooks = await runbookService.listRunbooks(req.query);
  return sendSuccess(res, { message: 'Runbooks fetched', data: runbooks });
});

export const getRunbook = asyncHandler(async (req, res) => {
  const runbook = await runbookService.getRunbookById(req.params.id);
  return sendSuccess(res, { message: 'Runbook fetched', data: runbook });
});

export const createRunbook = asyncHandler(async (req, res) => {
  const runbook = await runbookService.createRunbook(req.body, req.user.id);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Runbook created',
    data: runbook,
  });
});

export const updateRunbook = asyncHandler(async (req, res) => {
  const runbook = await runbookService.updateRunbook(req.params.id, req.body);
  return sendSuccess(res, { message: 'Runbook updated', data: runbook });
});

export const deleteRunbook = asyncHandler(async (req, res) => {
  await runbookService.deleteRunbook(req.params.id);
  return sendSuccess(res, { message: 'Runbook deleted', data: null });
});
