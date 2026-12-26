import { z } from 'zod';
import { INCIDENT_SEVERITIES, INCIDENT_STATUSES } from '../constants/domain.constants.js';
import {
  idParamSchema,
  objectIdSchema,
  optionalObjectIdSchema,
} from './common.validator.js';

export const createIncidentSchema = {
  body: z.object({
    title: z.string().trim().min(4, 'Title must be at least 4 characters').max(140),
    description: z
      .string()
      .trim()
      .min(10, 'Description must be at least 10 characters')
      .max(2000),
    severity: z.enum(INCIDENT_SEVERITIES).default('P2'),
    serviceId: objectIdSchema,
    runbookId: optionalObjectIdSchema,
    assigneeId: optionalObjectIdSchema,
  }),
};

export const updateIncidentSchema = {
  params: idParamSchema,
  body: z
    .object({
      title: z.string().trim().min(4).max(140).optional(),
      description: z.string().trim().min(10).max(2000).optional(),
      severity: z.enum(INCIDENT_SEVERITIES).optional(),
      serviceId: objectIdSchema.optional(),
      runbookId: optionalObjectIdSchema,
      assigneeId: optionalObjectIdSchema,
      rootCause: z.string().trim().max(1000).optional(),
      resolutionNotes: z.string().trim().max(1500).optional(),
    })
    .refine((data) => Object.values(data).some((v) => v !== undefined), {
      message: 'At least one field must be provided to update',
    }),
};

export const transitionIncidentStatusSchema = {
  params: idParamSchema,
  body: z.object({
    status: z.enum(INCIDENT_STATUSES),
    rootCause: z.string().trim().max(1000).optional(),
    resolutionNotes: z.string().trim().max(1500).optional(),
    note: z.string().trim().max(600).optional(),
  }),
};

export const addTimelineNoteSchema = {
  params: idParamSchema,
  body: z.object({
    message: z
      .string()
      .trim()
      .min(2, 'Timeline update cannot be empty')
      .max(600, 'Timeline update cannot exceed 600 characters'),
  }),
};

export const incidentIdParamSchema = {
  params: idParamSchema,
};

export const listIncidentsQuerySchema = {
  query: z.object({
    status: z.enum(INCIDENT_STATUSES).optional(),
    severity: z.enum(INCIDENT_SEVERITIES).optional(),
    serviceId: objectIdSchema.optional(),
    search: z.string().trim().max(80).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  }),
};
