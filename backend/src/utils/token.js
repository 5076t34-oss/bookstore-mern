import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

let devSecret = null;

/**
 * JWT signing secret.
 * Production must set JWT_SECRET. In development a random secret is generated
 * per server start (so tokens stop working after a restart — fine for local use).
 */
function getSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') throw new Error('JWT_SECRET is required in production');
  devSecret ??= crypto.randomBytes(32).toString('hex');
  return devSecret;
}

export function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, getSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

export function verifyToken(token) {
  return jwt.verify(token, getSecret()); // throws if invalid or expired
}
