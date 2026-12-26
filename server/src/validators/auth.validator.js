import { z } from 'zod';

export const registerSchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
    email: z.string().trim().email('Valid email address is required').toLowerCase(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password cannot exceed 72 characters'),
  }),
};

export const loginSchema = {
  body: z.object({
    email: z.string().trim().email('Valid email address is required').toLowerCase(),
    password: z.string().min(1, 'Password is required'),
  }),
};
