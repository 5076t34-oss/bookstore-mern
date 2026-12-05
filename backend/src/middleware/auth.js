import User from '../models/User.js';
import { verifyToken } from '../utils/token.js';

/**
 * Requires a valid "Authorization: Bearer <token>" header.
 * Loads the user from the database on every request, so a deleted user
 * or a changed role takes effect immediately, not when the token expires.
 */
export async function protect(req, res, next) {
  const header = req.get('authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Please log in' });
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    return res.status(401).json({ message: 'Session expired or invalid, please log in again' });
  }

  const user = await User.findById(payload.sub);
  if (!user) return res.status(401).json({ message: 'Account no longer exists' });

  req.user = user;
  next();
}

/** Use after `protect`. Only admins get through. */
export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'Admins only' });
  }
  next();
}
