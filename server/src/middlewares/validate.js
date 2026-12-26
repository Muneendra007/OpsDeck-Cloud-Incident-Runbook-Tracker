import { AppError } from '../utils/AppError.js';

/**
 * Validates request body, params, and query against provided Zod schemas.
 * Attaches parsed values back to req so handlers work with coerced/trimmed data.
 */
export function validate(schemas) {
  return (req, _res, next) => {
    const issues = [];

    for (const part of ['params', 'query', 'body']) {
      if (!schemas[part]) continue;
      const result = schemas[part].safeParse(req[part]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          issues.push({
            location: part,
            field: issue.path.join('.') || part,
            message: issue.message,
          });
        }
      } else {
        req[part] = result.data;
      }
    }

    if (issues.length > 0) {
      return next(new AppError(400, 'Request validation failed', 'VALIDATION_ERROR', issues));
    }

    return next();
  };
}
