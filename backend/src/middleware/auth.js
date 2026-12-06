import jwt from 'jsonwebtoken';
import { pool } from '../db/pool.js';
import { AuthError, ForbiddenError } from '../errors/AppError.js';

/**
 * Verifies the Bearer JWT token and loads the current user from PostgreSQL
 * so role and approval_limit are always authoritative on the server.
 */
export async function requireAuth(req, _res, next) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new AuthError('Missing or invalid Authorization header');
    }

    const token = header.slice(7).trim();
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET environment variable is not configured');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, secret);
    } catch {
      throw new AuthError('Invalid or expired token');
    }

    const { rows } = await pool.query(
      'SELECT id, email, name, role, approval_limit FROM users WHERE id = $1',
      [decoded.sub]
    );

    if (rows.length === 0) {
      throw new AuthError('User account no longer exists');
    }

    req.user = rows[0];
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Restricts route access to one of the allowed roles ('requester' | 'approver').
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AuthError());
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ForbiddenError(`This action requires one of the following roles: ${allowedRoles.join(', ')}`)
      );
    }
    next();
  };
}
