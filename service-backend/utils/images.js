const pool = require('../db');

async function withImages(products) {
  if (products.length === 0) return products;
  const [imgs] = await pool.query(
    'SELECT id, product_id, url FROM product_images WHERE product_id IN (?) ORDER BY sort_order, id',
    [products.map((p) => p.id)]
  );
  const map = new Map();
  imgs.forEach((i) => {
    if (!map.has(i.product_id)) map.set(i.product_id, []);
    map.get(i.product_id).push({ id: i.id, url: i.url });
  });
  return products.map((p) => ({ ...p, images: map.get(p.id) || [] }));
}

module.exports = { withImages };