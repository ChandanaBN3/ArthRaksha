import session from 'express-session';
import { db } from '../db/database.js';

// Session middleware – configured in server.js
export const sessionMiddleware = session({
  secret: process.env.SESSION_SECRET || 'change-me-please',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000 // 1 day
  }
});

export function requireAuth(req, res, next) {
  if (req.session && req.session.userId) {
    // attach user info to request for convenience
    req.user = { id: req.session.userId, role: req.session.role };
    return next();
  }
  return res.status(401).json({ success: false, error: 'Authentication required' });
}

export function requireRole(role) {
  return function (req, res, next) {
    if (req.session && req.session.role === role) {
      return next();
    }
    return res.status(403).json({ success: false, error: 'Forbidden' });
  };
}
