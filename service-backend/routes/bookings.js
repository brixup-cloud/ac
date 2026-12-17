const express = require('express');
const rateLimit = require('express-rate-limit');
const pool = require('../db');

const router = express.Router();

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 });
const APPLIANCES = ['AC', 'Washing Machine', 'Fridge'];
const phoneRe = /^[6-9]\d{9}$/;
const pinRe = /^\d{6}$/;

router.post('/bookings', limiter, async (req, res) => {
  try {
    const { customer_name, phone, appliance, brand, problem, address, pincode } = req.body;

    if (!customer_name?.trim()) return res.status(400).json({ message: 'Name venum' });
    if (!phoneRe.test(phone || '')) return res.status(400).json({ message: 'Correct 10-digit phone venum' });
    if (!APPLIANCES.includes(appliance)) return res.status(400).json({ message: 'AC / Fridge / Washing Machine select pannunga' });
    if (!problem?.trim()) return res.status(400).json({ message: 'Problem sollunga' });
    if (!address?.trim()) return res.status(400).json({ message: 'Address venum' });
    if (!pinRe.test(pincode || '')) return res.status(400).json({ message: '6-digit pincode venum' });

    const [result] = await pool.query(
      `INSERT INTO bookings (customer_name, phone, appliance, brand, problem, address, pincode)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [customer_name.trim(), phone, appliance, brand?.trim() || null, problem.trim(), address.trim(), pincode]
    );

    res.status(201).json({ message: 'Booking success', bookingId: result.insertId });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Track by phone + id
router.get('/track', async (req, res) => {
  try {
    const { phone, id, type } = req.query;
    if (!phoneRe.test(phone || '') || !/^\d+$/.test(id || '')) {
      return res.status(400).json({ message: 'Phone and ID correct-ah kudunga' });
    }

    if (type === 'order') {
      const [rows] = await pool.query(
        `SELECT id, status, subtotal, shipping_charge, total, courier_name, tracking_number, created_at
         FROM orders WHERE id = ? AND phone = ?`
        [id, phone]
      );
      if (!rows[0]) return res.status(404).json({ message: 'Order kidaikkala' });
      return res.json({ type: 'order', ...rows[0] });
    }

    const [rows] = await pool.query(
      `SELECT id, appliance, brand, problem, status, created_at
       FROM bookings WHERE id = ? AND phone = ?`,
      [id, phone]
    );
    if (!rows[0]) return res.status(404).json({ message: 'Booking kidaikkala' });
    res.json({ type: 'booking', ...rows[0] });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// My orders: phone number mattum podhum (name/address anuppaadhu)
const activityLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 });

router.get('/my-activity', activityLimiter, async (req, res) => {
  try {
    const { phone } = req.query;
    if (!phoneRe.test(phone || '')) {
      return res.status(400).json({ message: 'Correct 10-digit phone number kudunga' });
    }

    const [bookings] = await pool.query(
      `SELECT id, appliance, brand, problem, status, created_at
       FROM bookings WHERE phone = ? ORDER BY id DESC LIMIT 50`,
      [phone]
    );
    const [orders] = await pool.query(
      `SELECT id, status, subtotal, shipping_charge, total, courier_name, tracking_number, created_at
       FROM orders WHERE phone = ? ORDER BY id DESC LIMIT 50`,
      [phone]
    );

    if (orders.length > 0) {
      const [items] = await pool.query(
        `SELECT oi.order_id, p.name, oi.quantity, oi.price
         FROM order_items oi JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id IN (?)`,
        [orders.map((o) => o.id)]
      );
      orders.forEach((o) => {
        o.items = items
          .filter((i) => i.order_id === o.id)
          .map(({ name, quantity, price }) => ({ name, quantity, price }));
      });
    }

    res.json({ bookings, orders });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
