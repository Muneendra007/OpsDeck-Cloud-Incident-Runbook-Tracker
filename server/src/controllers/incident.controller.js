import * as incidentService from '../services/incident.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listIncidents = asyncHandler(async (req, res) => {
  const result = await incidentService.listIncidents(req.query);
  return sendSuccess(res, {
    message: 'Incidents fetched',
    data: result.items,
    meta: result.pagination,
  });
});

export const getStats = asyncHandler(async (_req, res) => {
  const stats = await incidentService.getDashboardStats();
  return sendSuccess(res, { message: 'Dashboard stats fetched', data: stats });
});

export const getIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.getIncidentById(req.params.id);
  return sendSuccess(res, { message: 'Incident fetched', data: incident });
});

export const createIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.createIncident(req.body, req.user);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Incident created',
    data: incident,
  });
});

export const updateIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.updateIncident(req.params.id, req.body, req.user);
  return sendSuccess(res, { message: 'Incident updated', data: incident });
});

export const transitionStatus = asyncHandler(async (req, res) => {
  const incident = await incidentService.transitionIncidentStatus(
    req.params.id,
    req.body,
    req.user
  );
  return sendSuccess(res, { message: 'Incident status updated', data: incident });
});

export const addTimelineNote = asyncHandler(async (req, res) => {
  const incident = await incidentService.addTimelineNote(
    req.params.id,
    req.body.message,
    req.user
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Timeline update added',
    data: incident,
  });
});

export const deleteIncident = asyncHandler(async (req, res) => {
  await incidentService.deleteIncident(req.params.id);
  return sendSuccess(res, { message: 'Incident deleted', data: null });
});
