import express from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/database.js';
import { sessionMiddleware } from '../middleware/auth.js';

const router = express.Router();

// Register
router.post('/register', async (req, res) => {
  const { fullName, email, password, confirmPassword } = req.body;
  if (!fullName || !email || !password || !confirmPassword) {
    return res.status(400).json({ success: false, error: 'All fields are required' });
  }
  if (password !== confirmPassword) {
    return res.status(400).json({ success: false, error: 'Passwords do not match' });
  }
  // Basic password strength: at least 8 chars, mix of letters & numbers
  const strong = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/.test(password);
  if (!strong) {
    return res.status(400).json({ success: false, error: 'Password must be at least 8 characters and contain letters and numbers' });
  }
  // Check email uniqueness
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ success: false, error: 'Email already registered' });
  }
  const salt = bcrypt.genSaltSync(10);
  const hash = bcrypt.hashSync(password, salt);
  const stmt = db.prepare('INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)');
  const info = stmt.run(fullName, email, hash, 'user');
  // Auto login after registration
  req.session.userId = info.lastInsertRowid;
  req.session.role = 'user';
  res.json({ success: true, userId: info.lastInsertRowid });
});

// Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, error: 'Email and password required' });
  }
  const user = db.prepare('SELECT id, password_hash, role FROM users WHERE email = ?').get(email);
  if (!user) {
    return res.status(401).json({ success: false, error: 'Invalid credentials' });
  }
  const valid = bcrypt.compareSync(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ success: false, error: 'Invalid credentials' });
  }
  req.session.userId = user.id;
  req.session.role = user.role;
  res.json({ success: true, userId: user.id, role: user.role });
});

// Logout
router.post('/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) return res.status(500).json({ success: false, error: 'Logout failed' });
    res.clearCookie('connect.sid');
    res.json({ success: true });
  });
});

// Me – returns current session info
router.get('/me', (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ success: false, error: 'Not authenticated' });
  }
  const user = db.prepare('SELECT id, full_name, email, preferred_language, role FROM users WHERE id = ?').get(req.session.userId);
  res.json({ success: true, user });
});

export default router;
