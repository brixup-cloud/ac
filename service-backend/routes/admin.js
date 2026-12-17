const express = require('express');
const pool = require('../db');
const { verifyToken, requireRole } = require('../middleware/auth');
const fs = require('fs');
const path = require('path');
const { upload } = require('../middleware/upload');
const { withImages } = require('../utils/images');

const router = express.Router();
router.use(verifyToken, requireRole('admin'));

const BOOKING_STATUSES = ['pending', 'assigned', 'in_progress', 'completed', 'cancelled'];
const ORDER_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

// ---------- Dashboard ----------
router.get('/stats', async (req, res) => {
  try {
    const [[b]] = await pool.query("SELECT COUNT(*) AS c FROM bookings WHERE status = 'pending'");
    const [[o]] = await pool.query("SELECT COUNT(*) AS c FROM orders WHERE status = 'pending'");
    const [[l]] = await pool.query('SELECT COUNT(*) AS c FROM products WHERE is_active = 1 AND stock <= 5');
    res.json({ pending_bookings: b.c, pending_orders: o.c, low_stock: l.c });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- Bookings ----------
router.get('/bookings', async (req, res) => {
  try {
    const { status } = req.query;
    const filter = BOOKING_STATUSES.includes(status);
    const [rows] = await pool.query(
      `SELECT id, customer_name, phone, appliance, brand, problem, address, pincode, status, created_at
       FROM bookings ${filter ? 'WHERE status = ?' : ''} ORDER BY id DESC LIMIT 200`,
      filter ? [status] : []
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/bookings/:id', async (req, res) => {
  try {
    const { status } = req.body;
    if (!BOOKING_STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status' });
    const [r] = await pool.query('UPDATE bookings SET status = ? WHERE id = ?', [status, req.params.id]);
    if (r.affectedRows === 0) return res.status(404).json({ message: 'Booking kidaikkala' });
    res.json({ message: 'Updated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- Orders ----------
router.get('/orders', async (req, res) => {
  try {
    const { status } = req.query;
    const filter = ORDER_STATUSES.includes(status);
    const [rows] = await pool.query(
      `SELECT id, customer_name, phone, pincode, state, subtotal, shipping_charge, total,
              status, courier_name, tracking_number, created_at
       FROM orders ${filter ? 'WHERE status = ?' : ''} ORDER BY id DESC LIMIT 200`,
      filter ? [status] : []
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/orders/:id', async (req, res) => {
  try {
    const [orders] = await pool.query('SELECT * FROM orders WHERE id = ?', [req.params.id]);
    if (!orders[0]) return res.status(404).json({ message: 'Order kidaikkala' });
    const [items] = await pool.query(
      `SELECT oi.product_id, p.name, oi.quantity, oi.price
       FROM order_items oi JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = ?`,
      [req.params.id]
    );
    res.json({ ...orders[0], items });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// status + shipping details (courier, tracking)
router.patch('/orders/:id', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const id = Number(req.params.id);
    const { status, courier_name, tracking_number } = req.body;
    if (!ORDER_STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status' });

    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT status FROM orders WHERE id = ? FOR UPDATE', [id]);
    const order = rows[0];
    if (!order) {
      await conn.rollback();
      return res.status(404).json({ message: 'Order kidaikkala' });
    }
    if (order.status === 'cancelled' && status !== 'cancelled') {
      await conn.rollback();
      return res.status(400).json({ message: 'Cancel aana order-a thirumba open panna mudiyaadhu' });
    }

    // cancel pannina stock thirumba serum
    if (status === 'cancelled' && order.status !== 'cancelled') {
      await conn.query(
        `UPDATE products p JOIN order_items oi ON oi.product_id = p.id
         SET p.stock = p.stock + oi.quantity WHERE oi.order_id = ?`,
        [id]
      );
    }

    await conn.query(
      `UPDATE orders SET status = ?,
         courier_name = COALESCE(?, courier_name),
         tracking_number = COALESCE(?, tracking_number),
         shipped_at = IF(? = 'shipped' AND shipped_at IS NULL, NOW(), shipped_at)
       WHERE id = ?`,
      [status, courier_name?.trim() || null, tracking_number?.trim() || null, status, id]
    );
    await conn.commit();
    res.json({ message: 'Updated' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: err.message });
  } finally {
    conn.release();
  }
});

// ---------- Categories ----------
router.post('/categories', async (req, res) => {
  try {
    const name = req.body.name?.trim();
    if (!name) return res.status(400).json({ message: 'Name venum' });
    const [r] = await pool.query('INSERT INTO categories (name) VALUES (?)', [name]);
    res.status(201).json({ id: r.insertId, name });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- Products / Stock ----------
router.get('/products', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.*, c.name AS category FROM products p
       JOIN categories c ON c.id = p.category_id ORDER BY p.id DESC`
    );
    res.json(await withImages(rows));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

function validateProduct(b) {
  if (!Number.isInteger(Number(b.category_id))) return 'Category select pannunga';
  if (!b.name?.trim()) return 'Name venum';
  if (!(Number(b.price) >= 0)) return 'Correct price venum';
  if (!Number.isInteger(Number(b.stock)) || Number(b.stock) < 0) return 'Correct stock venum';
  return null;
}

router.post('/products', async (req, res) => {
  try {
    const b = req.body;
    const error = validateProduct(b);
    if (error) return res.status(400).json({ message: error });
    const [r] = await pool.query(
      `INSERT INTO products (category_id, name, description, price, stock, image_url)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [b.category_id, b.name.trim(), b.description || null, b.price, b.stock, b.image_url || null]
    );
    res.status(201).json({ id: r.insertId });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/products/:id', async (req, res) => {
  try {
    const b = req.body;
    const error = validateProduct(b);
    if (error) return res.status(400).json({ message: error });
    const [r] = await pool.query(
      `UPDATE products SET category_id = ?, name = ?, description = ?, price = ?,
         stock = ?, image_url = ?, is_active = ? WHERE id = ?`,
      [b.category_id, b.name.trim(), b.description || null, b.price, b.stock,
       b.image_url || null, b.is_active === 0 || b.is_active === false ? 0 : 1, req.params.id]
    );
    if (r.affectedRows === 0) return res.status(404).json({ message: 'Product kidaikkala' });
    res.json({ message: 'Updated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// stock: { add: 10 } (add/reduce)  or  { stock: 25 } (set exact)
router.patch('/products/:id/stock', async (req, res) => {
  try {
    const { add, stock } = req.body;
    let r;
    if (add !== undefined) {
      if (!Number.isInteger(Number(add))) return res.status(400).json({ message: 'Invalid number' });
      [r] = await pool.query('UPDATE products SET stock = GREATEST(stock + ?, 0) WHERE id = ?', [Number(add), req.params.id]);
    } else if (stock !== undefined) {
      if (!Number.isInteger(Number(stock)) || Number(stock) < 0) return res.status(400).json({ message: 'Invalid number' });
      [r] = await pool.query('UPDATE products SET stock = ? WHERE id = ?', [Number(stock), req.params.id]);
    } else {
      return res.status(400).json({ message: 'add or stock kudunga' });
    }
    if (r.affectedRows === 0) return res.status(404).json({ message: 'Product kidaikkala' });
    const [rows] = await pool.query('SELECT id, stock FROM products WHERE id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// delete = hide (orders-la irukkura product-a nijamaa delete panna koodadhu)
router.delete('/products/:id', async (req, res) => {
  try {
    await pool.query('UPDATE products SET is_active = 0 WHERE id = ?', [req.params.id]);
    res.json({ message: 'Hidden' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- Shipping settings ----------
router.put('/settings', async (req, res) => {
  try {
    const charge = Number(req.body.shipping_charge);
    const freeAbove = Number(req.body.free_shipping_above);
    if (!(charge >= 0) || !(freeAbove >= 0)) return res.status(400).json({ message: 'Correct amount venum' });
    await pool.query(
      `INSERT INTO settings (setting_key, setting_value) VALUES
         ('shipping_charge', ?), ('free_shipping_above', ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [String(charge), String(freeAbove)]
    );
    res.json({ shipping_charge: charge, free_shipping_above: freeAbove });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
// ---------- Product photos (max 4 per product) ----------
function removeFiles(files) {
  files.forEach((f) => fs.unlink(f.path, () => {}));
}

router.post('/products/:id/images', (req, res) => {
  upload.array('images', 4)(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });
    const files = req.files || [];
    try {
      const id = Number(req.params.id);
      if (files.length === 0) {
        return res.status(400).json({ message: 'Photo select pannunga (JPG, PNG, WebP, max 5MB)' });
      }
      const [prod] = await pool.query('SELECT id FROM products WHERE id = ?', [id]);
      if (!prod[0]) {
        removeFiles(files);
        return res.status(404).json({ message: 'Product kidaikkala' });
      }
      const [[count]] = await pool.query('SELECT COUNT(*) AS c FROM product_images WHERE product_id = ?', [id]);
      if (count.c + files.length > 4) {
        removeFiles(files);
        return res.status(400).json({ message: 'Oru product-ku max 4 photos dhaan' });
      }
      const rows = files.map((f, i) => [id, `/uploads/products/${f.filename}`, count.c + i]);
      await pool.query('INSERT INTO product_images (product_id, url, sort_order) VALUES ?', [rows]);
      const [images] = await pool.query(
        'SELECT id, url FROM product_images WHERE product_id = ? ORDER BY sort_order, id',
        [id]
      );
      res.status(201).json({ images });
    } catch (e) {
      removeFiles(files);
      res.status(500).json({ message: e.message });
    }
  });
});

router.delete('/products/:id/images/:imageId', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT url FROM product_images WHERE id = ? AND product_id = ?',
      [req.params.imageId, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ message: 'Photo kidaikkala' });
    await pool.query('DELETE FROM product_images WHERE id = ?', [req.params.imageId]);
    fs.unlink(path.join(__dirname, '..', rows[0].url), () => {});
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;