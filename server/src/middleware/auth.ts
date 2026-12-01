import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import type { AuthUser, Role } from '../types.js';

export const SECRET = process.env.JWT_SECRET || 'xrecruit-dev-secret';

export function sign(u: AuthUser) {
  return jwt.sign(u, SECRET, { expiresIn: '7d' });
}
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer ')) return res.status(401).json({ error: 'Sign in to continue.' });
  try {
    req.user = jwt.verify(h.slice(7), SECRET) as AuthUser;
    next();
  } catch {
    res.status(401).json({ error: 'Your session has expired. Sign in again.' });
  }
}
export const requireRole = (...roles: Role[]) => (req: Request, res: Response, next: NextFunction) => {
  if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ error: 'You do not have access to this page.' });
  next();
};
