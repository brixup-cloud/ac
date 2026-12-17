const express = require('express');
const rateLimit = require('express-rate-limit');
const pool = require('../db');
const { getSettings } = require('./settings');

const router = express.Router();

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 });
const phoneRe = /^[6-9]\d{9}$/;
const pinRe = /^\d{6}$/;

function fail(status, message) {
  const e = new Error(message);
  e.status = status;
  return e;
}

router.post('/orders', limiter, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { customer_name, phone, address, pincode, state, items } = req.body;

    if (!customer_name?.trim()) throw fail(400, 'Name venum');
    if (!phoneRe.test(phone || '')) throw fail(400, 'Correct 10-digit phone venum');
    if (!address?.trim()) throw fail(400, 'Address venum');
    if (!pinRe.test(pincode || '')) throw fail(400, '6-digit pincode venum');
    if (!Array.isArray(items) || items.length === 0) throw fail(400, 'Cart empty');

    // merge duplicate products
    const qtyMap = new Map();
    for (const it of items) {
      const pid = Number(it.product_id);
      const qty = Number(it.quantity);
      if (!Number.isInteger(pid) || !Number.isInteger(qty) || qty < 1 || qty > 50) {
        throw fail(400, 'Invalid item');
      }
      qtyMap.set(pid, (qtyMap.get(pid) || 0) + qty);
    }

    await conn.beginTransaction();

    const [products] = await conn.query(
      'SELECT id, name, price, stock FROM products WHERE id IN (?) AND is_active = 1 FOR UPDATE',
      [[...qtyMap.keys()]]
    );
    if (products.length !== qtyMap.size) throw fail(400, 'Oru product ippo available illa');

    let subtotal = 0;
    const orderItems = [];
    for (const p of products) {
      const qty = qtyMap.get(p.id);
      if (p.stock < qty) throw fail(400, `${p.name} stock illa (${p.stock} mattum irukku)`);
      subtotal += Number(p.price) * qty;
      orderItems.push({ product_id: p.id, quantity: qty, price: Number(p.price) });
    }

    const settings = await getSettings(conn);
    const freeAbove = settings.free_shipping_above;
    const shipping = freeAbove > 0 && subtotal >= freeAbove ? 0 : settings.shipping_charge;
    const total = subtotal + shipping;

    const [orderResult] = await conn.query(
      `INSERT INTO orders (customer_name, phone, address, pincode, state, subtotal, shipping_charge, total, payment_method)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'cod')`,
      [customer_name.trim(), phone, address.trim(), pincode, state || null, subtotal, shipping, total]
    );
    const orderId = orderResult.insertId;

    await conn.query(
      'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ?',
      [orderItems.map((i) => [orderId, i.product_id, i.quantity, i.price])]
    );

    for (const i of orderItems) {
      await conn.query('UPDATE products SET stock = stock - ? WHERE id = ?', [i.quantity, i.product_id]);
    }

    await conn.commit();
    res.status(201).json({ message: 'Order success', orderId, subtotal, shipping_charge: shipping, total });
  } catch (err) {
    await conn.rollback();
    res.status(err.status || 500).json({ message: err.message });
  } finally {
    conn.release();
  }
});

module.exports = router;