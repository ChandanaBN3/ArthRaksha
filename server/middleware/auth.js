import session from 'express-session';

// Session middleware configured with secure defaults for local and production use
export const sessionMiddleware = session({
  secret: process.env.SESSION_SECRET || 'arthraksha-secure-session-secret-2026',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  }
});

export function requireAuth(req, res, next) {
  if (req.session && req.session.userId) {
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
