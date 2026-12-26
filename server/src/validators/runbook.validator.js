import { z } from 'zod';
import { INCIDENT_SEVERITIES, RUNBOOK_CATEGORIES } from '../constants/domain.constants.js';
import {
  idParamSchema,
  objectIdSchema,
  optionalObjectIdSchema,
} from './common.validator.js';

const stepSchema = z.object({
  order: z.coerce.number().int().min(1).max(20).optional(),
  title: z.string().trim().min(2, 'Step title is required').max(140),
  commandOrNote: z.string().trim().max(600).optional().default(''),
});

export const createRunbookSchema = {
  body: z.object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
    category: z.enum(RUNBOOK_CATEGORIES).default('other'),
    severityTag: z.enum(INCIDENT_SEVERITIES).default('P2'),
    summary: z.string().trim().min(5, 'Summary must be at least 5 characters').max(500),
    steps: z.array(stepSchema).min(1, 'At least one step is required').max(20),
    serviceId: optionalObjectIdSchema,
  }),
};

export const updateRunbookSchema = {
  params: idParamSchema,
  body: z
    .object({
      title: z.string().trim().min(3).max(120).optional(),
      category: z.enum(RUNBOOK_CATEGORIES).optional(),
      severityTag: z.enum(INCIDENT_SEVERITIES).optional(),
      summary: z.string().trim().min(5).max(500).optional(),
      steps: z.array(stepSchema).min(1).max(20).optional(),
      serviceId: optionalObjectIdSchema,
      markVerified: z.boolean().optional(),
    })
    .refine((data) => Object.values(data).some((v) => v !== undefined), {
      message: 'At least one field must be provided to update',
    }),
};

export const runbookIdParamSchema = {
  params: idParamSchema,
};

export const listRunbooksQuerySchema = {
  query: z.object({
    category: z.enum(RUNBOOK_CATEGORIES).optional(),
    severityTag: z.enum(INCIDENT_SEVERITIES).optional(),
    serviceId: objectIdSchema.optional(),
    search: z.string().trim().max(80).optional(),
  }),
};
