import * as serviceService from '../services/service.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listServices = asyncHandler(async (req, res) => {
  const services = await serviceService.listServices(req.query);
  return sendSuccess(res, { message: 'Services fetched', data: services });
});

export const getService = asyncHandler(async (req, res) => {
  const service = await serviceService.getServiceById(req.params.id);
  return sendSuccess(res, { message: 'Service fetched', data: service });
});

export const createService = asyncHandler(async (req, res) => {
  const service = await serviceService.createService(req.body, req.user.id);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Service created',
    data: service,
  });
});

export const updateService = asyncHandler(async (req, res) => {
  const service = await serviceService.updateService(req.params.id, req.body);
  return sendSuccess(res, { message: 'Service updated', data: service });
});

export const deleteService = asyncHandler(async (req, res) => {
  await serviceService.deleteService(req.params.id);
  return sendSuccess(res, { message: 'Service deleted', data: null });
});
