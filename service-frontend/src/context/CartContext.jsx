import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { CartContext } from './contexts';
import { getStockNumber } from '../utils/productHelpers';

const CART_STORAGE_KEY = 'sma_spare_parts_cart';
const EMPTY_CART = [];
let cachedRaw = null;
let cachedItems = EMPTY_CART;
const listeners = new Set();

function notifyListeners() {
  listeners.forEach((cb) => cb());
}

function getClientSnapshot() {
  if (typeof window === 'undefined') return EMPTY_CART;
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (raw === cachedRaw) return cachedItems;
    cachedRaw = raw;
    cachedItems = raw ? JSON.parse(raw) : EMPTY_CART;
    return cachedItems;
  } catch {
    return EMPTY_CART;
  }
}

function getServerSnapshot() {
  return EMPTY_CART;
}

function subscribe(cb) {
  listeners.add(cb);
  if (typeof window === 'undefined') return () => listeners.delete(cb);
  const onStorage = (e) => {
    if (e.key === CART_STORAGE_KEY) cb();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', onStorage);
  };
}

function writeCart(nextItems) {
  if (typeof window === 'undefined') return;
  const serialized = JSON.stringify(nextItems);
  cachedRaw = serialized;
  cachedItems = nextItems;
  localStorage.setItem(CART_STORAGE_KEY, serialized);
  notifyListeners();
}

export function CartProvider({ children }) {
  const items = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);

  const addToCart = useCallback((part, quantity = 1) => {
    const maxStock = getStockNumber(part);
    if (maxStock <= 0) return;

    const prev = getClientSnapshot();
    const existing = prev.find((item) => String(item.id) === String(part.id));
    const next = existing
      ? prev.map((item) =>
          String(item.id) === String(part.id)
            ? {
                ...item,
                stock: maxStock,
                price: Number(part.price) || item.price,
                qty: Math.min(item.qty + quantity, maxStock),
              }
            : item
        )
      : [
          ...prev,
          {
            id: part.id,
            product_id: part.id,
            name: part.name,
            sku: part.sku,
            category: part.category,
            brand: part.brand,
            price: Number(part.price) || 0,
            mrp: Number(part.mrp) || Number(part.price) || 0,
            stock: maxStock,
            qty: Math.min(quantity, maxStock),
          },
        ];
    writeCart(next);
  }, []);

  const updateQty = useCallback((id, qty, maxStockOverride) => {
    const prev = getClientSnapshot();
    const next =
      qty <= 0
        ? prev.filter((item) => String(item.id) !== String(id))
        : prev.map((item) => {
            if (String(item.id) !== String(id)) return item;
            const limit =
              typeof maxStockOverride === 'number'
                ? maxStockOverride
                : typeof item.stock === 'number'
                  ? item.stock
                  : Infinity;
            const clamped = limit > 0 ? Math.min(qty, limit) : qty;
            return {
              ...item,
              ...(typeof maxStockOverride === 'number' ? { stock: maxStockOverride } : {}),
              qty: clamped,
            };
          });
    writeCart(next);
  }, []);

  const removeFromCart = useCallback((id) => {
    const prev = getClientSnapshot();
    writeCart(prev.filter((item) => String(item.id) !== String(id)));
  }, []);

  const clearCart = useCallback(() => {
    writeCart([]);
  }, []);

  const summary = useMemo(() => {
    const count = items.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    return { count, subtotal };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        ...summary,
        addToCart,
        updateQty,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
