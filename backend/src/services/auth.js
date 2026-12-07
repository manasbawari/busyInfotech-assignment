import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db/pool.js';
import { AuthError, ValidationError } from '../errors/AppError.js';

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

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured');
  }

  const token = jwt.sign(
    { sub: user.id, role: user.role },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );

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
