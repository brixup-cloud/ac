const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');

const router = express.Router();

// Register (customer). admin_key correct-ah irundha admin aagum
router.post('/register', async (req, res) => {
  try {
    const { name, email, phone, password, address, admin_key } = req.body;

    if (!name || !phone || !password) {
      return res.status(400).json({ message: 'Name, phone, password venum' });
    }

    let role = 'customer';
    if (admin_key !== undefined) {
      if (!process.env.ADMIN_SETUP_KEY || admin_key !== process.env.ADMIN_SETUP_KEY) {
        return res.status(403).json({ message: 'Admin key thappu' });
      }
      role = 'admin';
    }

    const [exist] = await pool.query(
      'SELECT id FROM users WHERE phone = ? OR email = ?',
      [phone, email || null]
    );
    if (exist.length > 0) {
      return res.status(409).json({ message: 'Phone / email already register aagi irukku' });
    }

    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (name, email, phone, password, address, role) VALUES (?, ?, ?, ?, ?, ?)',
      [name, email || null, phone, hash, address || null, role]
    );

    res.status(201).json({ message: 'Register success', userId: result.insertId, role });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { phone, password } = req.body;

    if (!phone || !password) {
      return res.status(400).json({ message: 'Phone, password venum' });
    }

    const [rows] = await pool.query('SELECT * FROM users WHERE phone = ?', [phone]);
    const user = rows[0];
    if (!user) {
      return res.status(401).json({ message: 'Phone or password thappu' });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: 'Phone or password thappu' });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: { id: user.id, name: user.name, phone: user.phone, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;