import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db/pool.js';
import { AuthError, ValidationError } from '../errors/AppError.js';
import { formatCents, toCents } from '../utils/helpers.js';

function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured');
  }
  return jwt.sign(
    { sub: user.id, role: user.role },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );
}

export async function register({ email, password, name, role = 'requester', approval_limit = '0.00' }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const trimmedName = String(name || '').trim();
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    throw new ValidationError('Valid email is required');
  }
  if (!password || String(password).length < 6) {
    throw new ValidationError('Password must be at least 6 characters');
  }
  if (!trimmedName) {
    throw new ValidationError('Name is required');
  }
  if (role !== 'requester' && role !== 'approver') {
    throw new ValidationError("role must be 'requester' or 'approver'");
  }

  const limitCents = role === 'approver' ? toCents(approval_limit, 'approval_limit') : 0;
  const passwordHash = await bcrypt.hash(String(password), 10);

  const { rows } = await pool.query(
    `INSERT INTO users (email, password_hash, name, role, approval_limit)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, email, name, role, approval_limit, created_at`,
    [normalizedEmail, passwordHash, trimmedName, role, formatCents(limitCents)]
  );

  const user = rows[0];
  return { token: signToken(user), user };
}

export async function login({ email, password }) {
  if (!email || !password) {
    throw new ValidationError('Email and password are required');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const { rows } = await pool.query(
    'SELECT id, email, name, role, approval_limit, password_hash FROM users WHERE LOWER(email) = $1',
    [normalizedEmail]
  );

  if (rows.length === 0) {
    throw new AuthError('Invalid email or password');
  }

  const user = rows[0];
  const valid = await bcrypt.compare(String(password), user.password_hash);
  if (!valid) {
    throw new AuthError('Invalid email or password');
  }

  const token = signToken(user);

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      approval_limit: user.approval_limit,
    },
  };
}

export async function getProfile(userId) {
  const { rows } = await pool.query(
    'SELECT id, email, name, role, approval_limit, created_at FROM users WHERE id = $1',
    [userId]
  );
  if (rows.length === 0) {
    throw new AuthError('User account not found');
  }
  return rows[0];
}

export async function listOwners() {
  const { rows } = await pool.query(
    `SELECT id, name, email
     FROM users
     WHERE role = 'requester'
     ORDER BY name ASC`
  );
  return rows;
}
