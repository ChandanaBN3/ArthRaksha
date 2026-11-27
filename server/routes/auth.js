import express from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/database.js';

const router = express.Router();

// Register new user
router.post('/register', async (req, res) => {
  try {
    const body = req.body || {};
    const rawName = body.fullName || body.name;
    const { email, password, confirmPassword } = body;

    if (!rawName || typeof rawName !== 'string' || !rawName.trim()) {
      return res.status(400).json({ success: false, error: 'Full name is required' });
    }

    const trimmedName = rawName.trim();

    if (!email || typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({ success: false, error: 'Email is required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({ success: false, error: 'Please enter a valid email address' });
    }

    if (!password || typeof password !== 'string') {
      return res.status(400).json({ success: false, error: 'Password is required' });
    }

    if (!confirmPassword || typeof confirmPassword !== 'string') {
      return res.status(400).json({ success: false, error: 'Please confirm your password' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, error: 'Passwords do not match' });
    }

    // Password strength: at least 8 characters, at least one letter and at least one number
    const strong = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(password);
    if (!strong) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 8 characters and contain both letters and numbers'
      });
    }

    // Check email uniqueness
    const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)').get(normalizedEmail);
    if (existing) {
      return res.status(409).json({ success: false, error: 'Email already registered' });
    }

    let newUserId;
    try {
      const salt = bcrypt.genSaltSync(10);
      const hash = bcrypt.hashSync(password, salt);
      const stmt = db.prepare('INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)');
      const info = stmt.run(trimmedName, normalizedEmail, hash, 'user');
      newUserId = Number(info.lastInsertRowid);
    } catch (dbErr) {
      if (dbErr && dbErr.message && (dbErr.message.includes('UNIQUE constraint') || dbErr.message.includes('already exists'))) {
        return res.status(409).json({ success: false, error: 'Email already registered' });
      }
      console.error('Database insertion error during registration:', dbErr);
      return res.status(500).json({ success: false, error: 'Failed to create user account' });
    }

    const newUser = {
      id: newUserId,
      full_name: trimmedName,
      email: normalizedEmail,
      role: 'user',
      preferred_language: 'en'
    };

    // Auto login after registration
    if (req.session) {
      req.session.userId = newUserId;
      req.session.role = 'user';
      req.session.save((err) => {
        if (err) {
          console.warn('Session save warning during registration:', err);
        }
        return res.status(201).json({ success: true, userId: newUserId, user: newUser });
      });
    } else {
      return res.status(201).json({ success: true, userId: newUserId, user: newUser });
    }
  } catch (err) {
    console.error('Registration unhandled error:', err);
    if (err && err.message && (err.message.includes('UNIQUE constraint') || err.message.includes('already exists'))) {
      return res.status(409).json({ success: false, error: 'Email already registered' });
    }
    return res.status(500).json({ success: false, error: 'Registration failed. Please try again.' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || typeof email !== 'string' || !email.trim() || !password || typeof password !== 'string') {
      return res.status(400).json({ success: false, error: 'Email and password are required' });
    }

    const normalizedEmail = (email || '').trim().toLowerCase();
    const user = db.prepare('SELECT id, full_name, email, password_hash, role, preferred_language FROM users WHERE LOWER(email) = LOWER(?)').get(normalizedEmail);

    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }

    const valid = bcrypt.compareSync(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }

    const userData = {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      preferred_language: user.preferred_language
    };

    if (req.session) {
      req.session.userId = user.id;
      req.session.role = user.role;
      req.session.save((err) => {
        if (err) {
          console.warn('Session save warning during login:', err);
        }
        return res.json({ success: true, userId: user.id, role: user.role, user: userData });
      });
    } else {
      return res.json({ success: true, userId: user.id, role: user.role, user: userData });
    }
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ success: false, error: 'Login failed. Please try again.' });
  }
});

// Logout
router.post('/logout', (req, res) => {
  try {
    if (!req.session) {
      res.clearCookie('connect.sid');
      return res.json({ success: true, message: 'Logged out successfully' });
    }
    req.session.destroy((err) => {
      if (err) {
        console.warn('Session destroy warning during logout:', err);
      }
      res.clearCookie('connect.sid');
      return res.json({ success: true, message: 'Logged out successfully' });
    });
  } catch (err) {
    console.error('Logout error:', err);
    res.clearCookie('connect.sid');
    return res.json({ success: true, message: 'Logged out successfully' });
  }
});

// Me - returns current authenticated user profile or guest status
router.get('/me', (req, res) => {
  try {
    if (!req.session || !req.session.userId) {
      return res.status(200).json({
        success: true,
        authenticated: false,
        user: null
      });
    }

    const user = db.prepare('SELECT id, full_name, email, preferred_language, role, created_at FROM users WHERE id = ?').get(req.session.userId);
    if (!user) {
      if (req.session) {
        req.session.destroy(() => {});
      }
      res.clearCookie('connect.sid');
      return res.status(200).json({
        success: true,
        authenticated: false,
        user: null
      });
    }

    return res.status(200).json({
      success: true,
      authenticated: true,
      user
    });
  } catch (err) {
    console.error('Me endpoint error:', err);
    return res.status(500).json({ success: false, error: 'Failed to fetch user profile' });
  }
});

export default router;
