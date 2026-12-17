const express = require('express');
const pool = require('../db');

const router = express.Router();

async function getSettings(conn = pool) {
  const [rows] = await conn.query('SELECT setting_key, setting_value FROM settings');
  const map = {};
  rows.forEach((r) => (map[r.setting_key] = r.setting_value));
  return {
    shipping_charge: Number(map.shipping_charge || 0),
    free_shipping_above: Number(map.free_shipping_above || 0),
  };
}

router.get('/settings', async (req, res) => {
  try {
    res.json(await getSettings());
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = { router, getSettings };