import axios from 'axios';
import { SPARE_PARTS } from '../data/parts';
import { MOCK_BOOKINGS, MOCK_ORDERS } from '../data/bookings';

const LOCAL_BOOKINGS_KEY = 'sma_local_bookings';
const LOCAL_ORDERS_KEY = 'sma_local_orders';

const DEFAULT_SETTINGS = {
  shipping_charge: 80,
  free_shipping_above: 999,
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const readLocalList = (key, fallback) => {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeLocalList = (key, list) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
};

export const normalizePhone = (phone) => String(phone || '').replace(/\D/g, '').slice(-10);

export const productsApi = {
  getProducts: async () => {
    try {
      const { data } = await api.get('/products');
      const list = Array.isArray(data) ? data : data?.products;
      if (Array.isArray(list)) return list;
      return SPARE_PARTS;
    } catch {
      return SPARE_PARTS;
    }
  },
};

export const settingsApi = {
  getSettings: async () => {
    try {
      const { data } = await api.get('/settings');
      if (data && typeof data.shipping_charge === 'number') {
        return {
          shipping_charge: Number(data.shipping_charge) || 0,
          free_shipping_above: Number(data.free_shipping_above) || 0,
        };
      }
      return DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  },
};

export const bookingsApi = {
  createBooking: async (payload) => {
    try {
      const { data } = await api.post('/bookings', payload);
      return data?.booking || data;
    } catch (err) {
      if (err?.response) {
        throw err;
      }
      const existing = readLocalList(LOCAL_BOOKINGS_KEY, MOCK_BOOKINGS);
      const created = {
        id: `BK-${Math.floor(1000 + Math.random() * 8999)}`,
        ...payload,
        status: 'pending',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      writeLocalList(LOCAL_BOOKINGS_KEY, [created, ...existing]);
      return created;
    }
  },
};

export const ordersApi = {
  createOrder: async (payload) => {
    try {
      const { data } = await api.post('/orders', payload);
      return data?.order || data;
    } catch (err) {
      if (err?.response) {
        throw err;
      }
      // Offline mock fallback only when backend is unreachable
      const settings = await settingsApi.getSettings();
      let subtotal = 0;
      const detailedItems = (payload.items || []).map((it) => {
        const product = SPARE_PARTS.find((p) => p.id === it.product_id);
        const price = product ? product.price : 0;
        subtotal += price * it.quantity;
        return {
          product_id: it.product_id,
          name: product?.name || it.product_id,
          quantity: it.quantity,
          price,
        };
      });
      const isFree =
        settings.free_shipping_above > 0 && subtotal >= settings.free_shipping_above;
      const shipping_charge = isFree ? 0 : settings.shipping_charge;
      const total = subtotal + shipping_charge;

      const existing = readLocalList(LOCAL_ORDERS_KEY, MOCK_ORDERS);
      const created = {
        id: `ORD-${Math.floor(1000 + Math.random() * 8999)}`,
        customer_name: payload.customer_name,
        phone: payload.phone,
        address: payload.address,
        pincode: payload.pincode,
        state: payload.state,
        email: payload.email || '',
        payment_method: 'cod',
        items: detailedItems,
        subtotal,
        shipping_charge,
        total,
        status: 'pending',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      writeLocalList(LOCAL_ORDERS_KEY, [created, ...existing]);
      return created;
    }
  },
};

export const myActivityApi = {
  getByPhone: async (phone) => {
    const cleanPhone = normalizePhone(phone);
    const { data } = await api.get('/my-activity', {
      params: { phone: cleanPhone },
    });
    return {
      bookings: Array.isArray(data?.bookings) ? data.bookings : [],
      orders: Array.isArray(data?.orders) ? data.orders : [],
    };
  },
};

export default api;
