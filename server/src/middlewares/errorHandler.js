import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/**
 * Normalizes operational, Mongoose, JWT, and unexpected errors into a
 * predictable JSON error payload.
 */
export function errorHandler(err, _req, res, _next) {
  let normalized = err;

  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    normalized = new AppError(400, 'Database validation failed', 'DB_VALIDATION_ERROR', details);
  } else if (err.name === 'CastError') {
    normalized = new AppError(400, `Invalid value for ${err.path}`, 'INVALID_IDENTIFIER');
  } else if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern || {});
    const fieldLabel = fields.length > 0 ? fields.join(', ') : 'resource';
    normalized = new AppError(409, `Duplicate value for ${fieldLabel}`, 'DUPLICATE_RESOURCE', {
      fields,
    });
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    normalized = new AppError(401, 'Invalid or expired authentication token', 'UNAUTHORIZED');
  } else if (err.type === 'entity.parse.failed') {
    normalized = new AppError(400, 'Malformed JSON request body', 'INVALID_JSON');
  }

  const statusCode = normalized.statusCode || 500;
  const code = normalized.code || 'INTERNAL_SERVER_ERROR';
  const message =
    statusCode >= 500 && env.nodeEnv === 'production'
      ? 'An unexpected server error occurred'
      : normalized.message || 'Internal server error';

  const body = {
    success: false,
    error: {
      code,
      message,
    },
  };

  if (normalized.details) {
    body.error.details = normalized.details;
  }

  if (statusCode >= 500 && env.nodeEnv !== 'test') {
    console.error('[ErrorHandler]', err);
  }

  return res.status(statusCode).json(body);
}
