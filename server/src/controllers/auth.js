import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { COOKIE, cookieOptions, signToken } from '../middleware/auth.js';

const publicUser = (u) => ({ id: String(u._id), name: u.name, email: u.email });
const { maxAge: _ignored, ...clearOptions } = cookieOptions;

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.findOne({ email })) {
    throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists. Try signing in.', {
      email: 'Already registered',
    });
  }
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 10) });
  res.cookie(COOKIE, signToken(user._id), cookieOptions);
  res.status(201).json({ user: publicUser(user) });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) throw new AppError(401, 'BAD_CREDENTIALS', 'Email or password is incorrect.');
  res.cookie(COOKIE, signToken(user._id), cookieOptions);
  res.json({ user: publicUser(user) });
});

export const logout = (_req, res) => {
  res.clearCookie(COOKIE, clearOptions);
  res.json({ ok: true });
};

export const me = (req, res) => res.json({ user: publicUser(req.user) });

export const updateMe = asyncHandler(async (req, res) => {
  req.user.name = req.body.name;
  await req.user.save();
  res.json({ user: publicUser(req.user) });
});
