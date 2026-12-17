require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const pool = require('./db');
const { verifyToken } = require('./middleware/auth');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT COUNT(*) AS tables_count FROM information_schema.tables WHERE table_schema = ?',
      [process.env.DB_NAME]
    );
    res.json({ status: 'ok', tables: rows[0].tables_count });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// Auth (login limiter munnaadi irukkanum)
app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 }));
app.use('/api/auth/register', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { maxAge: '7d' }));
app.use('/api/auth', require('./routes/auth'));

app.get('/api/me', verifyToken, (req, res) => {
  res.json({ user: req.user });
});

// Admin
app.use('/api/admin', require('./routes/admin'));

// Public
app.use('/api', require('./routes/bookings'));
app.use('/api', require('./routes/products'));
app.use('/api', require('./routes/orders'));
app.use('/api', require('./routes/settings').router);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));