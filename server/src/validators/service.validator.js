import { z } from 'zod';
import {
  SERVICE_ENVIRONMENTS,
  SERVICE_HEALTH_STATUSES,
} from '../constants/domain.constants.js';
import { idParamSchema } from './common.validator.js';

const serviceBodyBase = {
  name: z.string().trim().min(2, 'Service name must be at least 2 characters').max(80),
  environment: z.enum(SERVICE_ENVIRONMENTS).default('production'),
  ownerTeam: z.string().trim().min(2, 'Owner team is required').max(60),
  healthStatus: z.enum(SERVICE_HEALTH_STATUSES).default('operational'),
  description: z.string().trim().max(400).optional().default(''),
};

export const createServiceSchema = {
  body: z.object(serviceBodyBase),
};

export const updateServiceSchema = {
  params: idParamSchema,
  body: z
    .object({
      name: serviceBodyBase.name.optional(),
      environment: z.enum(SERVICE_ENVIRONMENTS).optional(),
      ownerTeam: serviceBodyBase.ownerTeam.optional(),
      healthStatus: z.enum(SERVICE_HEALTH_STATUSES).optional(),
      description: z.string().trim().max(400).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided to update',
    }),
};

export const serviceIdParamSchema = {
  params: idParamSchema,
};

export const listServicesQuerySchema = {
  query: z.object({
    environment: z.enum(SERVICE_ENVIRONMENTS).optional(),
    healthStatus: z.enum(SERVICE_HEALTH_STATUSES).optional(),
    search: z.string().trim().max(80).optional(),
  }),
};
