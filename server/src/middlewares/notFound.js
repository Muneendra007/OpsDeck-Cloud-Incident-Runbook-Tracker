import { AppError } from '../utils/AppError.js';

/**
 * Handles requests that do not match any registered Express route.
 */
export function notFoundHandler(req, _res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`, 'ROUTE_NOT_FOUND'));
}
