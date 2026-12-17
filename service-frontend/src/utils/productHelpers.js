import { filesUrl } from '../config';

export function getProductPhotos(product) {
  if (!product) return [];
  const urls = [];
  if (Array.isArray(product.images)) {
    for (const img of product.images) {
      const resolved = filesUrl(img?.url || img);
      if (resolved && !urls.includes(resolved)) {
        urls.push(resolved);
      }
    }
  }
  if (urls.length === 0 && product.image_url) {
    const resolved = filesUrl(product.image_url);
    if (resolved) urls.push(resolved);
  }
  return urls;
}

export function getProductMainPhoto(product) {
  return getProductPhotos(product)[0] || '';
}

export function getStockNumber(product) {
  const n = Number(product?.stock ?? 0);
  return Number.isFinite(n) ? n : 0;
}
