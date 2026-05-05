import express from 'express';
import db from '../db/index.js';
import { generateToken } from '../middleware/auth.js';

const router = express.Router();

// Get or create user by Telegram ID
router.post('/auth', (req, res) => {
  try {
    const { telegram_id, username, first_name, last_name } = req.body;

    if (!telegram_id) {
      return res.status(400).json({ error: 'Telegram ID is required' });
    }

    // Find or create user
    let user = db.prepare('SELECT * FROM users WHERE telegram_id = ?').get(telegram_id);

    if (!user) {
      const stmt = db.prepare(`
        INSERT INTO users (telegram_id, username, first_name, last_name)
        VALUES (?, ?, ?, ?)
      `);
      stmt.run(telegram_id, username || null, first_name || null, last_name || null);
      user = db.prepare('SELECT * FROM users WHERE telegram_id = ?').get(telegram_id);
    } else {
      // Update user info
      const stmt = db.prepare(`
        UPDATE users 
        SET username = ?, first_name = ?, last_name = ?
        WHERE telegram_id = ?
      `);
      stmt.run(username || null, first_name || null, last_name || null, telegram_id);
    }

    const token = generateToken(user);

    res.json({
      success: true,
      user: {
        id: user.id,
        telegramId: user.telegram_id,
        username: user.username,
        firstName: user.first_name,
        lastName: user.last_name,
        isAdmin: !!user.is_admin
      },
      token
    });
  } catch (error) {
    console.error('Auth error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
});

// Check if admin exists (for initial setup)
router.get('/admin-exists', (req, res) => {
  try {
    const admin = db.prepare('SELECT id FROM users WHERE is_admin = 1').get();
    res.json({ exists: !!admin });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create first admin (only if no admins exist)
router.post('/create-admin', (req, res) => {
  try {
    const { telegram_id, username, first_name, last_name } = req.body;

    const existingAdmin = db.prepare('SELECT id FROM users WHERE is_admin = 1').get();
    if (existingAdmin) {
      return res.status(400).json({ error: 'Admin already exists' });
    }

    if (!telegram_id) {
      return res.status(400).json({ error: 'Telegram ID is required' });
    }

    // Create or update user as admin
    let user = db.prepare('SELECT * FROM users WHERE telegram_id = ?').get(telegram_id);

    if (!user) {
      const stmt = db.prepare(`
        INSERT INTO users (telegram_id, username, first_name, last_name, is_admin)
        VALUES (?, ?, ?, ?, 1)
      `);
      stmt.run(telegram_id, username || null, first_name || null, last_name || null);
      user = db.prepare('SELECT * FROM users WHERE telegram_id = ?').get(telegram_id);
    } else {
      const stmt = db.prepare(`
        UPDATE users 
        SET username = ?, first_name = ?, last_name = ?, is_admin = 1
        WHERE telegram_id = ?
      `);
      stmt.run(username || null, first_name || null, last_name || null, telegram_id);
    }

    const token = generateToken(user);

    res.json({
      success: true,
      user: {
        id: user.id,
        telegramId: user.telegram_id,
        username: user.username,
        firstName: user.first_name,
        lastName: user.last_name,
        isAdmin: true
      },
      token
    });
  } catch (error) {
    console.error('Create admin error:', error);
    res.status(500).json({ error: 'Failed to create admin' });
  }
});

export default router;
