const express = require('express');
const pool = require('../db');

const router = express.Router();

router.get('/categories', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, name FROM categories ORDER BY name');
    res.json(await withImages(rows));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/products', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.id, p.name, p.description, p.price, p.stock, p.image_url,
              p.category_id, c.name AS category
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.is_active = 1
       ORDER BY p.id DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;