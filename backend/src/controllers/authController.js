import User from '../models/User.js';
import { signToken } from '../utils/token.js';

const authResponse = (user) => ({ token: signToken(user), user });

/** POST /api/auth/register  { name, email, password } */
export async function register(req, res) {
  const { name, email, password } = req.body ?? {};

  if (typeof email === 'string' && (await User.exists({ email: email.toLowerCase().trim() }))) {
    return res.status(409).json({ message: 'An account with this email already exists' });
  }

  // Role is deliberately NOT taken from the request: nobody can sign themselves up as admin.
  const user = await User.create({ name, email, password });
  res.status(201).json(authResponse(user));
}

/** POST /api/auth/login  { email, password } */
export async function login(req, res) {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

  // Same message whether the email or the password is wrong,
  // so attackers can't use the login form to find out which emails are registered.
  if (!user || !(await user.checkPassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  res.json(authResponse(user));
}

/** GET /api/auth/me  (requires token) */
export function me(req, res) {
  res.json(req.user);
}
