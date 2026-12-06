export class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class ValidationError extends AppError {
  constructor(message, details = null) {
    super(message, 400, details);
  }
}

export class AuthError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action') {
    super(message, 403);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Conflict with current resource state', details = null) {
    super(message, 409, details);
  }
}

export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

/**
 * Centralized Express error-handling middleware.
 * Maps domain AppErrors and PostgreSQL constraint errors to JSON responses.
 */
export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    const payload = { error: err.message };
    if (err.details) payload.details = err.details;
    return res.status(err.statusCode).json(payload);
  }

  // PostgreSQL error codes: unique_violation, foreign_key_violation, check_violation, raise_exception
  if (err?.code === '23505') {
    return res.status(409).json({ error: 'Duplicate record violates a unique constraint' });
  }
  if (err?.code === '23503') {
    return res.status(409).json({ error: 'Referenced record prevents this operation' });
  }
  if (err?.code === '23514' || err?.code === '22P02') {
    return res.status(400).json({ error: 'Invalid input or constraint violation' });
  }
  if (err?.code === 'P0001') {
    return res.status(403).json({ error: err.message || 'Immutable history cannot be modified' });
  }

  console.error('[Unhandled Error]', err);
  return res.status(500).json({ error: 'Internal server error' });
}
